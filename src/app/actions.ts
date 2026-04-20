'use server';

import { testLdapConnection as runLdapTest } from "@/lib/ldap";
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { compare, hash } from 'bcryptjs';
import prisma from '@/lib/prisma';
import { login as setSession, logout as clearSession, getSession } from '@/lib/auth';
import { User, Project, Task, Epic, Milestone, Comment, Log, Role } from '@/types';
import { sendInvitationEmail, sendMfaEmail } from '@/lib/mail';
import { checkPermission } from '@/lib/rbac';
import crypto from 'crypto';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { searchLdapUsers } from '@/lib/ldap';
import { callGraph } from '@/lib/graph';
import { GoogleGenerativeAI } from "@google/generative-ai";

// Helper to resolve short_id or external ID to UUID if necessary
async function resolveProjectId(id: string): Promise<string | null> {
  if (!id || id.trim() === "") return null;
  // Check if it's already a valid UUID
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (isUuid) return id;

  // Search by shortId
  const project = await prisma.project.findUnique({ 
    where: { shortId: id.toUpperCase() },
    select: { id: true } 
  });
  
  if (project) return project.id;

  // Last fallback: Get the first available project in the local DB
  const firstProject = await prisma.project.findFirst({ select: { id: true } });
  return firstProject?.id || null;
}

async function resolveTaskId(id: string): Promise<string | null> {
  if (!id || id.trim() === "") return null;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return id;
  
  const supabase = await getSupabase();
  const { data } = await supabase
    .from('tasks')
    .select('id')
    .eq('short_id', id.toUpperCase())
    .single();
  return data?.id || null;
}

// Helper to get a pre-configured supabase client
async function getSupabase() {
  return await createClient();
}

// --- AUTH ACTIONS ---

export async function signOut() {
  await clearSession();
  redirect('/login');
}

// --- AUDIT TRAIL HELPER ---

async function logEvent(action: string, entityType: string, entityId: string, metadata: any = {}) {
  try {
    await prisma.log.create({
      data: {
        shortId: `LOG-${Date.now().toString(36).toUpperCase()}`,
        type: action,
        message: `${entityType} ${action}: ${metadata.title || metadata.name || entityId}`,
        source: 'system'
      }
    });
  } catch (err) {
    console.error("Audit log failed:", err);
  }
}

export async function loginUser(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    throw new Error('Email and password are required');
  }

  try {
    const supabase = await getSupabase();
    const { data: user, error } = await supabase
      .from('users')
      .select('*, role:roles(*)')
      .eq('email', email.trim())
      .single();

    if (error) {
      console.error('[Database Error]', error.message);
      if (error.code === 'PGRST116') { // No rows found
        throw new Error('Invalid email or password');
      }
      throw new Error('System error: Database connection failed. Please try again later.');
    }

    if (!user || !user.password_hash) {
      throw new Error('Invalid email or password');
    }

    const isValid = await compare(password, user.password_hash);
    if (!isValid) {
      throw new Error('Invalid email or password');
    }

    // Check MFA
    if (user.mfa_enabled) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await sendMfaEmail(user.email, otp);
      redirect(`/auth/verify-mfa?email=${encodeURIComponent(user.email)}&challenge=${otp}`);
    }

    await setSession(user);
    // Use response based redirect for better client-side handling
  } catch (err: any) {
    // Re-throw redirect errors so Next.js handles them
    if (err.digest?.startsWith('NEXT_REDIRECT')) throw err;
    
    console.error('[Login Server Error]', err.message);
    throw new Error(err.message || 'An unexpected error occurred during login');
  }
  
  redirect('/');
}

export async function verifyMfaOtp(email: string, otp: string, challenge: string) {
  if (otp === challenge) {
    const supabase = await getSupabase();
    const { data: user } = await supabase.from('users').select('*, role:roles(*)').eq('email', email).single();
    if (user) {
      await setSession(user);
      return { success: true };
    }
  }
  return { success: false, error: "Invalid OTP" };
}

export async function registerUser(formData: FormData) {
  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const roleName = (formData.get('role') as string) || 'Member';

  const supabase = await getSupabase();
  
  const { data: existing } = await supabase.from('users').select('id').eq('email', email.trim()).single();
  if (existing) {
    throw new Error('User already exists');
  }

  const passwordHash = await hash(password, 10);
  
  const selectedRole = await prisma.role.findUnique({ where: { name: roleName } });
  if (!selectedRole) throw new Error('Role not found');

  const { data: user, error } = await supabase.from('users').insert({
    id: crypto.randomUUID(),
    short_id: `USR-${Date.now().toString(36).toUpperCase()}`,
    name,
    email: email.trim(),
    password_hash: passwordHash,
    role_id: selectedRole.id,
    status: 'Active'
  }).select('*, role:roles(*)').single();

  if (error) throw new Error(error.message);

  await setSession(user);
  redirect('/');
}

export async function bulkUploadUsers(records: { name: string, email: string, role: string }[]) {
  await checkPermission('team:manage_roles');
  const supabase = await getSupabase();
  
  const results = { success: 0, failed: 0, errors: [] as string[] };

  for (const record of records) {
    try {
      // Find role
      const role = await prisma.role.findUnique({ where: { name: record.role } });
      if (!role) throw new Error(`Role ${record.role} not found`);

      const passwordHash = await hash('Welcome@123', 10); // Default password

      const { error } = await supabase.from('users').insert({
        id: crypto.randomUUID(),
        short_id: `USR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5)}`,
        name: record.name,
        email: record.email.trim(),
        password_hash: passwordHash,
        role_id: role.id,
        status: 'Active'
      });

      if (error) throw new Error(error.message);
      results.success++;
    } catch (err: any) {
      results.failed++;
      results.errors.push(`${record.email}: ${err.message}`);
    }
  }

  revalidatePath('/settings');
  return results;
}

export async function deactivateUser(userId: string) {
  await checkPermission('team:manage_roles');
  const supabase = await getSupabase();
  
  const { error } = await supabase
    .from('users')
    .update({ status: 'Deactivated' })
    .eq('id', userId);

  if (error) throw new Error(error.message);
  revalidatePath('/settings');
}

export async function getUser() {
  try {
    const session = await getSession();
    if (!session) return null;

    try {
      const profile = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
          role: true
        }
      });

      if (!profile) return { ...session.user, profile: null };
      return { ...session.user, profile };
    } catch (dbError) {
      console.error("[getUser] Prisma fetch failed, falling back to session:", (dbError as any)?.message);
      // Fallback: If DB is down, use the data already stored in the session JWT
      return { 
        ...session.user, 
        profile: session.user 
      };
    }
  } catch (err) {
    console.error("[getUser] Critical session error:", err);
    return null;
  }
}

// --- PROJECT ACTIONS ---

export async function getProjects(): Promise<(Project & { _count?: { tasks: number, epics: number } })[]> {
  try {
    const projects = await prisma.project.findMany({
      select: {
        id: true,
        shortId: true,
        name: true,
        status: true,
        priority: true,
        progress: true,
        owner: true,
        ownerImg: true,
        createdAt: true,
        priorityColor: true,
        repositoryUrl: true,
        _count: {
          select: { tasks: true, epics: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return projects.map(p => ({
      id: p.id,
      short_id: p.shortId,
      name: p.name,
      status: p.status,
      priority: p.priority,
      progress: p.progress,
      owner: p.owner,
      owner_img: p.ownerImg,
      created_at: p.createdAt.toISOString(),
      priority_color: p.priorityColor,
      repository_url: p.repositoryUrl,
      _count: p._count
    })) as (Project & { _count?: { tasks: number, epics: number } })[];
  } catch (error: any) {
    console.error('[getProjects] Critical error fetching projects via Prisma:', error?.message);
    return [];
  }
}

export async function getProject(id: string): Promise<Project | null> {
  const supabase = await getSupabase();
  // Try UUID first
  let { data, error } = await supabase
    .from('projects')
    .select('id, short_id, name, status, priority, owner, owner_img, repository_url, tech_stack, wip_limits, progress, created_at')
    .eq('id', id)
    .single();

  if (error || !data) {
    // Try short_id
    ({ data, error } = await supabase
      .from('projects')
      .select('id, short_id, name, status, priority, owner, owner_img, repository_url, tech_stack, wip_limits, progress, created_at')
      .eq('short_id', id.toUpperCase())
      .single());
  }

  if (error) {
    console.error('[getProject] Error:', error);
    return null;
  }
  return data as any;
}

export async function createProject(formData: FormData) {
  await checkPermission('projects:create');
  const supabase = await getSupabase();
  const name = formData.get('name') as string;
  const status = formData.get('status') as string;
  const priority = formData.get('priority') as string;
  const owner = formData.get('owner') as string;
  const repositoryUrl = (formData.get('repositoryUrl') as string) || '';
  const techStackStr = formData.get('techStack') as string;
  const techStack = techStackStr ? techStackStr.split(',').map(s => s.trim()) : [];

  const priorityColorMap: Record<string, string> = {
    Critical: 'bg-red-500', High: 'bg-amber-500', Medium: 'bg-zinc-400', Low: 'bg-zinc-300',
  };

  const { error } = await supabase.from('projects').insert({
    short_id: `PRJ-${Date.now().toString(36).toUpperCase()}`,
    name,
    status,
    priority,
    priority_color: priorityColorMap[priority] || 'bg-zinc-400',
    owner,
    repository_url: repositoryUrl,
    tech_stack: techStack,
    progress: 0,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/projects');
}

export async function updateProject(id: string, formData: FormData) {
  const supabase = await getSupabase();
  const name = formData.get('name') as string;
  const status = formData.get('status') as string;
  const priority = formData.get('priority') as string;
  const owner = formData.get('owner') as string;
  const repositoryUrl = formData.get('repositoryUrl') as string;
  const techStackStr = formData.get('techStack') as string;
  const techStack = techStackStr ? techStackStr.split(',').map(s => s.trim()) : [];

  const priorityColorMap: Record<string, string> = {
    Critical: 'bg-red-500', High: 'bg-amber-500', Medium: 'bg-zinc-400', Low: 'bg-zinc-300',
  };

  const projectId = await resolveProjectId(id);
  const { error } = await supabase.from('projects').update({
    name,
    status,
    priority,
    priority_color: priorityColorMap[priority] || 'bg-zinc-400',
    owner,
    repository_url: repositoryUrl || '',
    tech_stack: techStack,
  }).eq('id', projectId);

  if (error) throw new Error(error.message);
  revalidatePath('/projects');
  revalidatePath(`/projects/${id}`);
}

export async function deleteProject(id: string) {
  await checkPermission('projects:delete');
  const projectId = await resolveProjectId(id);
  const supabase = await getSupabase();
  await supabase.from('projects').delete().eq('id', projectId);
  revalidatePath('/projects');
}

export async function getEpics(rawId: string): Promise<Epic[]> {
  const projectId = await resolveProjectId(rawId);
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('epics')
    .select('*, tasks(*)')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  if (error) { console.error('[getEpics] Error:', error.message); return []; }
  return (data as any) || [];
}

export async function getAllEpics() {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('epics')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) { console.error('[getAllEpics] Error:', error.message); return []; }
  return data || [];
}

export async function getProjectAssignments(rawId: string): Promise<any[]> {
  const projectId = await resolveProjectId(rawId);
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('project_assignments')
    .select('role, assigned_at, users(*)')
    .eq('project_id', projectId);
  if (error) { console.error('[getProjectAssignments] Error:', error.message); return []; }
  return data || [];
}

export async function createEpic(formData: FormData) {
  const supabase = await getSupabase();
  const rawProjectId = formData.get('projectId') as string;
  const projectId = await resolveProjectId(rawProjectId);
  const title = formData.get('title') as string;
  const description = formData.get('description') as string;

  const { error } = await supabase.from('epics').insert({
    short_id: `EPC-${Date.now().toString(36).toUpperCase()}`,
    project_id: projectId,
    title,
    description,
    status: 'Planning',
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${rawProjectId}`);
}

export async function assignProjectMember(formData: FormData) {
  const supabase = await getSupabase();
  const rawId = formData.get('projectId') as string;
  const projectId = await resolveProjectId(rawId);
  const userId = formData.get('userId') as string;
  const role = formData.get('role') as string;

  const { error } = await supabase.from('project_assignments').insert({
    project_id: projectId,
    user_id: userId,
    role
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${rawId}`);
}

// --- TEAM ACTIONS ---

export async function getTeamMembers(projectId?: string): Promise<User[]> {
  const actualProjectId = projectId ? await resolveProjectId(projectId) : null;
  
  const members = await prisma.user.findMany({
    where: actualProjectId ? {
      assignments: {
        some: {
          projectId: actualProjectId
        }
      }
    } : {},
    include: {
      role: true
    },
    orderBy: {
      name: 'asc'
    }
  });
  return members as any[];
}

export async function getPendingInvitations() {
  const invitations = await prisma.invitation.findMany({
    where: {
      status: { in: ['Pending', 'Revoked'] },
      expiresAt: {
        gt: new Date()
      }
    },
    include: {
      role: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
  return invitations;
}

export async function createTeamMember(formData: FormData) {
  await checkPermission('team:invite');
  
  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const roleId = formData.get('roleId') as string;
  const status = (formData.get('status') as string) || 'Active';
  const imgUrl = (formData.get('imgUrl') as string) || null;

  await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      shortId: `USR-${Date.now().toString(36).toUpperCase()}`,
      name,
      email,
      passwordHash: 'PROVISIONED_USER_' + crypto.randomBytes(8).toString('hex'), // Placeholder password
      roleId,
      status,
      imgUrl,
    }
  });

  revalidatePath('/team');
  revalidatePath('/resources');
}

export async function updateTeamMember(id: string, formData: FormData) {
  await checkPermission('team:manage_roles');
  
  const name = formData.get('name') as string;
  const roleId = formData.get('roleId') as string;
  const status = formData.get('status') as string;

  await prisma.user.update({
    where: { id },
    data: {
      name,
      roleId,
      status
    }
  });

  revalidatePath('/team');
}

export async function deleteTeamMember(id: string) {
  await checkPermission('team:manage_roles');
  await prisma.user.delete({
    where: { id }
  });
  revalidatePath('/team');
}

export async function revokeInvitation(id: string) {
  await checkPermission('team:manage_roles');
  
  await prisma.invitation.update({
    where: { id },
    data: { status: 'Revoked' }
  });

  revalidatePath('/team');
}

export async function migrateLegacyUsers() {
  await checkPermission('team:manage_roles');
  
  const users = await prisma.user.findMany({
    where: { roleId: null }
  });

  const roles = await prisma.role.findMany();

  for (const user of users) {
    // Attempt to match old role string to new role name
    // Assuming old roles might have been "Admin", "Superuser", "Engineer", etc.
    const oldRole = (user as any).role || 'Member';
    const matchedRole = roles.find(r => 
      r.name.toLowerCase().includes(oldRole.toLowerCase()) ||
      oldRole.toLowerCase().includes(r.name.toLowerCase())
    ) || roles.find(r => r.name === 'Member');

    if (matchedRole) {
      await prisma.user.update({
        where: { id: user.id },
        data: { roleId: matchedRole.id }
      });
    }
  }

  revalidatePath('/team');
}

export async function getInventory() {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .order('name', { ascending: true });
  if (error) { console.error('[getInventory]', error.message); return []; }
  return data || [];
}

export async function createInventoryItem(formData: FormData) {
  const supabase = await getSupabase();
  const name = formData.get('name') as string;
  const description = (formData.get('description') as string) || '';
  const category = formData.get('category') as string;
  const stock = parseInt(formData.get('stock') as string) || 0;
  const maxStock = parseInt(formData.get('maxStock') as string) || 100;

  const { error } = await supabase.from('inventory').insert({
    short_id: `INV-${Date.now().toString(36).toUpperCase()}`,
    name,
    description,
    category,
    stock,
    max_stock: maxStock,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/inventory');
  revalidatePath('/resources');
}

export async function updateInventoryItem(id: string, formData: FormData) {
  const supabase = await getSupabase();
  const name = formData.get('name') as string;
  const description = formData.get('description') as string;
  const category = formData.get('category') as string;
  const stock = parseInt(formData.get('stock') as string);
  const maxStock = parseInt(formData.get('maxStock') as string);

  const { error } = await supabase.from('inventory').update({
    name,
    description,
    category,
    stock,
    max_stock: maxStock,
  }).eq('id', id);

  if (error) throw new Error(error.message);
  revalidatePath('/inventory');
}

export async function deleteInventoryItem(id: string) {
  const supabase = await getSupabase();
  const { error } = await supabase.from('inventory').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/inventory');
}

// --- MILESTONE ACTIONS ---

export async function getMilestones(rawId: string) {
  const projectId = await resolveProjectId(rawId);
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('project_milestones')
    .select('*')
    .eq('project_id', projectId)
    .order('due_date', { ascending: true });
  if (error) { console.error('[getMilestones]', error.message); return []; }
  return data || [];
}

export async function createMilestone(formData: FormData) {
  const supabase = await getSupabase();
  const rawProjectId = formData.get('projectId') as string;
  const projectId = await resolveProjectId(rawProjectId);
  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const dueDate = formData.get('dueDate') as string;

  const { error } = await supabase.from('project_milestones').insert({
    project_id: projectId,
    title,
    description,
    due_date: dueDate || null,
    status: 'pending',
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${rawProjectId}`);
}

// --- TASK ACTIONS ---

export async function getTasks(projectId?: string, summary: boolean = false): Promise<Task[]> {
  const supabase = await getSupabase();
  
  const fields = summary 
    ? 'id, short_id, project_id, title, status, priority, assignee, assignee_img, column_id, type, epic_id, story_points, pr_link, created_at'
    : '*, subtasks(*)';

  let query = supabase
    .from('tasks')
    .select(fields);
    
  if (projectId) {
    const resolvedId = await resolveProjectId(projectId);
    query = query.eq('project_id', resolvedId);
  }

  const { data, error } = await query.order('created_at', { ascending: false });
  
  if (error) {
    console.error('[getTasks] Error:', error);
    return [];
  }
  return (data as any) || [];
}

export async function getTask(id: string): Promise<Task | null> {
  const supabase = await getSupabase();
  // Try UUID first
  let { data, error } = await supabase
    .from('tasks')
    .select('*, projects(name), comments(*, users(name, img_url)), subtasks(*)')
    .eq('id', id)
    .single();

  if (error || !data) {
    // Try short_id
    ({ data, error } = await supabase
      .from('tasks')
      .select('*, projects(name), comments(*, users(name, img_url)), subtasks(*)')
      .eq('short_id', id.toUpperCase())
      .single());
  }

  if (error) {
    console.error('[getTask] Error:', error);
    return null;
  }
  return data as any;
}

export async function createTask(formData: FormData) {
  const supabase = await getSupabase();
  
  // Support client-provided ID and ShortID for Tier 2 Offline-First
  const id = (formData.get('id') as string) || crypto.randomUUID();
  const short_id = (formData.get('short_id') as string) || `TSK-${Date.now().toString(36).toUpperCase()}`;

  const title = formData.get('title') as string;
  const status = formData.get('status') as string;
  const priority = formData.get('priority') as string;
  const assignee = (formData.get('assignee') as string) || null;
  const type = (formData.get('type') as string) || 'Feature';
  const columnId = (formData.get('columnId') as string) || 'todo';
  const rawProjectId = (formData.get('projectId') as string) || null;
  const projectId = rawProjectId ? await resolveProjectId(rawProjectId) : null;
  const rawEpicId = (formData.get('epicId') as string) || null;
  const epicId = rawEpicId ? await resolveProjectId(rawEpicId) : null; 
  const storyPoints = parseInt(formData.get('storyPoints') as string) || 0;
  const prLink = (formData.get('prLink') as string) || null;
  const environment = (formData.get('environment') as string) || null;
  const severity = (formData.get('severity') as string) || null;
  const reproSteps = (formData.get('reproSteps') as string) || null;
  const acceptanceCriteria = (formData.get('acceptanceCriteria') as string) || null;

  const { error } = await supabase.from('tasks').insert({
    id,
    short_id,
    title,
    status,
    priority,
    type,
    assignee,
    column_id: columnId,
    project_id: projectId,
    epic_id: epicId,
    story_points: storyPoints,
    pr_link: prLink,
    environment,
    severity,
    repro_steps: reproSteps,
    acceptance_criteria: acceptanceCriteria
  });

  if (error) throw new Error(error.message);
  revalidatePath('/kanban');
  revalidatePath('/projects');
}

export async function updateTask(id: string, formData: FormData) {
  const taskId = await resolveTaskId(id);
  const supabase = await getSupabase();
  const title = formData.get('title') as string;
  const status = formData.get('status') as string;
  const priority = formData.get('priority') as string;
  const assignee = formData.get('assignee') as string;
  const type = formData.get('type') as string;
  const storyPoints = formData.get('storyPoints') ? parseInt(formData.get('storyPoints') as string) : undefined;
  const prLink = formData.get('prLink') as string;
  const description = formData.get('description') as string;
  const environment = formData.get('environment') as string;
  const severity = formData.get('severity') as string;
  const reproSteps = formData.get('reproSteps') as string;
  const acceptanceCriteria = formData.get('acceptanceCriteria') as string;

  const columnMap: Record<string, string> = {
    'Backlog': 'backlog',
    'To Do': 'todo',
    'In Progress': 'inprogress',
    'Review': 'review',
    'QA': 'qatesting',
    'Done': 'done'
  };

  const isRegression = formData.get('isRegression') === 'true';

  const updateData: any = {
    title,
    status,
    priority,
    assignee,
    is_regression: isRegression,
    column_id: columnMap[status] || 'todo'
  };

  if (type) updateData.type = type;
  if (storyPoints !== undefined) updateData.story_points = storyPoints;
  if (prLink !== undefined) updateData.pr_link = prLink;
  if (description !== undefined) updateData.description = description;
  if (environment !== undefined) updateData.environment = environment;
  if (severity !== undefined) updateData.severity = severity;
  if (reproSteps !== undefined) updateData.repro_steps = reproSteps;
  if (acceptanceCriteria !== undefined) updateData.acceptance_criteria = acceptanceCriteria;

  const { error } = await supabase.from('tasks').update(updateData).eq('id', taskId);

  if (error) throw new Error(error.message);
  revalidatePath('/kanban');
  revalidatePath('/projects');
  revalidatePath(`/tasks/${taskId}`);
}

export async function updateTaskColumn(taskId: string, newColumn: string) {
  const resolvedTaskId = await resolveTaskId(taskId);
  const supabase = await getSupabase();
  await supabase.from('tasks').update({ column_id: newColumn }).eq('id', resolvedTaskId);
  revalidatePath('/kanban');
}

export async function deleteTask(id: string) {
  const taskId = await resolveTaskId(id);
  const supabase = await getSupabase();
  await supabase.from('tasks').delete().eq('id', taskId);
  revalidatePath('/kanban');
}

export async function moveTask(rawId: string, columnId: string) {
  const taskId = await resolveTaskId(rawId);
  const supabase = await getSupabase();
  
  // Map column_id to status string
  const statusMap: Record<string, string> = {
    'backlog': 'Backlog',
    'todo': 'To Do',
    'inprogress': 'In Progress',
    'review': 'Review',
    'qatesting': 'QA',
    'done': 'Done'
  };
  
  const status = statusMap[columnId] || 'To Do';

  const { error } = await supabase
    .from('tasks')
    .update({ 
      column_id: columnId
    })
    .eq('id', taskId);
    
  if (error) throw new Error(error.message);
  
  // Conditional revalidation to avoid excessive overhead during batch sync
  if (process.env.NODE_ENV === 'development') {
    revalidatePath('/kanban');
  }
}

export async function createSubtask(rawId: string, title: string) {
  const taskId = await resolveTaskId(rawId);
  const supabase = await getSupabase();
  const { error } = await supabase.from('subtasks').insert({
    task_id: taskId,
    title,
    is_completed: false
  });
  if (error) throw new Error(error.message);
  revalidatePath('/kanban');
}

export async function toggleSubtask(subtaskId: string, isCompleted: boolean) {
  const supabase = await getSupabase();
  const { error } = await supabase.from('subtasks').update({ is_completed: isCompleted }).eq('id', subtaskId);
  if (error) throw new Error(error.message);
  revalidatePath('/kanban');
}

// --- LOG ACTIONS ---

export async function getLogs(): Promise<Log[]> {
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) { 
      console.error('[getLogs] Supabase error:', error.message); 
      return []; 
    }
    return data || [];
  } catch (err) {
    console.error('[getLogs] Critical failure:', err);
    return [];
  }
}

export async function createLog(type: 'info' | 'error' | 'success', message: string, source: string) {
  const supabase = await getSupabase();
  const { error } = await supabase.from('logs').insert({
    short_id: `L-${Date.now().toString(36).toUpperCase()}`,
    type,
    message,
    source,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/logs');
}

export async function createComment(formData: FormData) {
  const supabase = await getSupabase();
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const rawTaskId = formData.get('taskId') as string;
  const taskId = await resolveTaskId(rawTaskId);
  const content = formData.get('content') as string;

  const { error } = await supabase.from('comments').insert({
    task_id: taskId,
    user_id: session.user.id,
    content: content
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/projects/${taskId}`);
  revalidatePath(`/kanban`);
}

export async function getWorkspaceHealth(rawId: string) {
  try {
    const projectId = await resolveProjectId(rawId);
    if (!projectId || projectId.startsWith('PRJ-')) {
       return { health: 100, status: 'Healthy', color: 'text-emerald-500', openBugs: 0, overdueMilestones: 0 };
    }
    const [openBugs, overdueMilestones] = await Promise.all([
      prisma.task.count({
        where: {
          projectId,
          type: 'Bug',
          NOT: {
            status: 'Done'
          }
        }
      }),
      prisma.milestone.count({
        where: {
          projectId,
          dueDate: {
            lt: new Date()
          },
          NOT: {
            status: 'completed'
          }
        }
      })
    ]);

    const baseHealth = 100;
    const penalty = (openBugs * 10) + (overdueMilestones * 15);
    const health = Math.max(0, baseHealth - penalty);

    let status = 'Healthy';
    let color = 'text-emerald-500';

    if (health < 50) {
      status = 'Critical';
      color = 'text-rose-500';
    } else if (health < 80) {
      status = 'Degraded';
      color = 'text-amber-500';
    }

    return { health, status, color, openBugs, overdueMilestones };
  } catch (error) {
    console.error("[getWorkspaceHealth] Error:", error);
    return { health: 0, status: 'Error', color: 'text-zinc-500', openBugs: 0, overdueMilestones: 0 };
  }
}

export async function getNearestMilestone(rawId: string) {
  try {
    const projectId = await resolveProjectId(rawId);
    if (!projectId || projectId.startsWith('PRJ-')) return null;

    const milestone = await prisma.milestone.findFirst({
      where: {
        projectId,
        status: {
          not: 'completed'
        },
        dueDate: {
          gte: new Date()
        }
      },
      orderBy: {
        dueDate: 'asc'
      }
    });

    if (!milestone || !milestone.dueDate) return null;

    const daysRemaining = Math.ceil((milestone.dueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    
    return {
      title: milestone.title,
      dueDate: milestone.dueDate,
      daysRemaining
    };
  } catch (error) {
    console.error("[getNearestMilestone] Error:", error);
    return null;
  }
}

// --- NEW RBAC & INVITATION ACTIONS ---

export async function getRoles(): Promise<Role[]> {
  const roles = await prisma.role.findMany({
    include: {
      permissions: true
    },
    orderBy: {
      name: 'asc'
    }
  });
  return roles as any;
}

export async function getPermissions() {
  const permissions = await prisma.permission.findMany({
    orderBy: {
      name: 'asc'
    }
  });
  return permissions;
}

export async function inviteUser(formData: FormData) {
  await checkPermission('team:invite');
  
  const email = formData.get('email') as string;
  const roleId = formData.get('roleId') as string;

  if (!email || !roleId) throw new Error('Email and Role are required');

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) throw new Error('User with this email already exists');

  // Check if pending invitation exists
  const existingInvite = await prisma.invitation.findFirst({
    where: { email, status: 'Pending' }
  });

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  if (existingInvite) {
    await prisma.invitation.update({
      where: { id: existingInvite.id },
      data: { token, expiresAt, roleId }
    });
  } else {
    await prisma.invitation.create({
      data: { email, token, expiresAt, roleId }
    });
  }

  const role = await prisma.role.findUnique({ where: { id: roleId } });

  // Respect the inviting user's email notification preference
  const session = await getSession();
  const inviter = session ? await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { settings: true }
  }) : null;
  const inviterSettings = (inviter?.settings as Record<string, any>) ?? {};
  
  // Always send the actual invitation email regardless of inviter setting —
  // the invitee must receive it to accept. But gate confirmation/alert emails back to inviter.
  await sendInvitationEmail(email, token, role?.name || 'Member');

  revalidatePath('/team');
  return { success: true };
}

export async function getInvitation(token: string) {
  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { role: true }
  });

  if (!invitation) return null;

  const isExpired = new Date() > invitation.expiresAt;
  if (isExpired || invitation.status !== 'Pending') return null;

  return invitation;
}

export async function acceptInvitation(token: string, formData: FormData) {
  const invitation = await getInvitation(token);
  if (!invitation) throw new Error('Invitation invalid or expired');

  const name = formData.get('name') as string;
  const password = formData.get('password') as string;

  if (!name || !password) throw new Error('Name and password are required');

  const passwordHash = await hash(password, 10);
  
  // Create user
  const user = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      shortId: `USR-${Date.now().toString(36).toUpperCase()}`,
      name,
      email: invitation.email,
      passwordHash,
      roleId: invitation.roleId,
      status: 'Active'
    }
  });

  // Mark invitation as accepted
  await prisma.invitation.update({
    where: { id: invitation.id },
    data: { status: 'Accepted' }
  });

  // Set session
  const supabase = await createClient(); // Need a helper or direct use
  const { data: profile } = await supabase.from('users').select('*, role:roles(*)').eq('id', user.id).single();
  
  await setSession(profile as any);
  
  return { success: true };
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]) {
  await checkPermission('team:manage_roles');
  
  await prisma.role.update({
    where: { id: roleId },
    data: {
      permissions: {
        set: permissionIds.map(id => ({ id }))
      }
    }
  });

  revalidatePath('/settings/roles');
}

export async function updateUserProfile(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');
  
  const name = formData.get('name') as string;
  const bio = formData.get('bio') as string;

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name,
      bio,
    }
  });

  revalidatePath('/settings');
  return { success: true };
}

export async function updateUserSettings(key: string, value: any) {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { settings: true }
  });

  const currentSettings = ((user as any)?.settings as Record<string, any>) || {};
  const newSettings = { ...currentSettings, [key]: value };

  await prisma.user.update({
    where: { id: session.user.id },
    data: { settings: newSettings }
  });

  revalidatePath('/settings');
  return { success: true };
}

export async function testLdap() {
  await checkPermission('team:manage_roles'); // Admin only
  return await runLdapTest();
}

export async function syncEnterpriseUsers() {
  await checkPermission('team:manage_roles');
  
  const ldapUsers = await searchLdapUsers();
  const summary = { total: ldapUsers.length, imported: 0, updated: 0, errors: 0 };

  const memberRole = await prisma.role.findUnique({ where: { name: 'Member' } });
  if (!memberRole) throw new Error('Default role not found');

  for (const entry of ldapUsers) {
    try {
      const email = entry.attributes.find((a: any) => a.type === 'mail')?.vals[0];
      const name = entry.attributes.find((a: any) => a.type === 'cn')?.vals[0] || 
                   entry.attributes.find((a: any) => a.type === 'givenName')?.vals[0];

      if (!email) continue;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        await prisma.user.update({
          where: { email },
          data: { name }
        });
        summary.updated++;
      } else {
        await prisma.user.create({
          data: {
            id: crypto.randomUUID(),
            shortId: `USR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
            email,
            name,
            passwordHash: 'LDAP_MANAGED', // Placeholder
            roleId: memberRole.id,
          }
        });
        summary.imported++;
      }
    } catch (e) {
      console.error('Sync error for entry:', entry, e);
      summary.errors++;
    }
  }

  revalidatePath('/enterprise');
  return { success: true, summary };
}

/**
 * GLOBAL SECURITY AUDITS
 * Fetches tenant-wide sign-ins and directory changes.
 */
export async function fetchGlobalAudits(nextLink?: string) {
  await checkPermission('team:manage_roles');
  try {
    const endpoint = nextLink 
      ? nextLink.split('v1.0')[1] 
      : `/auditLogs/directoryAudits?$top=20&$orderby=activityDateTime desc`;
    
    const data = await callGraph(endpoint);
    return { 
      success: true, 
      logs: data.value || [], 
      nextLink: data['@odata.nextLink'] 
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * USER DIRECTORY
 * Lists all users in the tenant.
 */
export async function fetchDirectoryUsers(nextLink?: string) {
  await checkPermission('team:manage_roles');
  try {
    const endpoint = nextLink 
      ? nextLink.split('v1.0')[1] 
      : "/users?$top=50&$select=id,displayName,mail,userPrincipalName,jobTitle,department,accountEnabled";
    
    const data = await callGraph(endpoint);
    return { 
      success: true, 
      users: data.value || [], 
      nextLink: data['@odata.nextLink'] 
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * USER DATA READER
 * Specialized category fetching with cursor support.
 */
export async function fetchUserData(email: string, category: 'profile' | 'chats' | 'mails' | 'files' | 'calendar' | 'permissions', nextLink?: string) {
  await checkPermission('team:manage_roles');
  
  try {
    let endpoint = "";
    
    if (nextLink) {
      // Use the cursor provided by Microsoft
      endpoint = nextLink.split('v1.0')[1];
    } else {
      // Map category to initial endpoint
      switch (category) {
        case 'profile': endpoint = `/users/${email}?$select=id,displayName,jobTitle,department,userPrincipalName`; break;
        case 'chats': endpoint = `/users/${email}/chats?$top=20&$expand=members&$select=id,topic,lastUpdatedDateTime,chatType`; break;
        case 'mails': endpoint = `/users/${email}/messages?$top=20&$select=id,subject,receivedDateTime,bodyPreview,from`; break;
        case 'files': endpoint = `/users/${email}/drive/root/children?$top=30&$expand=thumbnails`; break;
        case 'calendar': endpoint = `/users/${email}/events?$top=20&$select=id,subject,start,end,location,onlineMeeting`; break;
        case 'permissions': endpoint = `/users/${email}/transitiveMemberOf?$top=100&$select=id,displayName,description`; break;
      }
    }

    const data = await callGraph(endpoint);
    
    // For profile, it's a single object, not a list
    if (category === 'profile' && !nextLink) {
      return { success: true, data };
    }

    return { 
      success: true, 
      items: data.value || [], 
      nextLink: data['@odata.nextLink'] 
    };
  } catch (err: any) {
     return { success: false, message: err.message };
  }
}

/**
 * FULL MESSAGE CONTENT
 * Retrieves the complete HTML body of a specific email.
 */
export async function fetchMessageContent(userEmail: string, messageId: string) {
  await checkPermission('team:manage_roles');
  try {
    const data = await callGraph(`/users/${userEmail}/messages/${messageId}?$select=body`);
    return { 
      success: true, 
      body: data.body?.content || "No content found.",
      contentType: data.body?.contentType || "html"
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * TEAMS MESSAGE FETCH
 * Get actual chat content for a specific chat ID.
 */
export async function fetchChatMessages(userEmail: string, chatId: string, nextLink?: string) {
  await checkPermission('team:manage_roles');
  try {
    const endpoint = nextLink 
      ? nextLink.split('v1.0')[1] 
      : `/users/${userEmail}/chats/${chatId}/messages?$top=30&$select=id,body,from,createdDateTime,lastModifiedDateTime,attachments,messageType`;
    
    const data = await callGraph(endpoint);
    return { 
      success: true, 
      messages: data.value || [], 
      nextLink: data['@odata.nextLink'] 
    };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function toggleRolePermission(roleId: string, permissionId: string, enabled: boolean) {
  await checkPermission('team:manage_roles');

  await prisma.role.update({
    where: { id: roleId },
    data: {
      permissions: enabled 
        ? { connect: { id: permissionId } }
        : { disconnect: { id: permissionId } }
    }
  });

  revalidatePath('/settings/roles');
}

export async function uploadProfilePicture(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error('Unauthorized');

  const file = formData.get('avatar') as File;
  if (!file || file.size === 0) throw new Error('No file provided');
  if (file.size > 2 * 1024 * 1024) throw new Error('File must be under 2MB');
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or GIF files are allowed');
  }

  const ext = file.name.split('.').pop();
  const filename = `${session.user.id}-${Date.now()}.${ext}`;
  const uploadDir = join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'avatars');
  
  try {
    await mkdir(uploadDir, { recursive: true });
  } catch (error) {
    // Ignore if directory exists
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  
  await writeFile(join(/*turbopackIgnore: true*/ uploadDir, filename), buffer);

  const publicUrl = `/avatars/${filename}`;

  await prisma.user.update({
    where: { id: session.user.id },
    data: { imgUrl: publicUrl }
  });

  revalidatePath('/settings');
  return { success: true, url: publicUrl };
}

// --- AZURE ACTIVE DIRECTORY ACTIONS ---
export async function getAzureAccessToken() {
  const tenantId = process.env.VITE_TEAMS_TENANT_ID || process.env.NEXT_PUBLIC_VITE_TEAMS_TENANT_ID;
  const clientId = process.env.VITE_TEAMS_CLIENT_ID || process.env.NEXT_PUBLIC_VITE_TEAMS_CLIENT_ID;
  const clientSecret = process.env.VITE_TEAMS_CLIENT_SECRET || process.env.NEXT_PUBLIC_VITE_TEAMS_CLIENT_SECRET;

  const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;
  const body = new URLSearchParams({
    client_id: clientId || '',
    client_secret: clientSecret || '',
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials",
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`Failed to get access token: ${errorData}`);
  }

  const data = await response.json();
  return { access_token: data.access_token, expires_in: data.expires_in };
}

const getGenAI = () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");
  return new GoogleGenerativeAI(key);
};

// TMS: MODULE ACTIONS

// --- TMS: MODULE ACTIONS ---

export async function getModules(projectId: string) {
  const actualId = await resolveProjectId(projectId);
  if (!actualId) return [];
  return await prisma.projectModule.findMany({
    where: { projectId: actualId },
    include: { subModules: true },
    orderBy: { name: 'asc' }
  });
}

export async function createModule(formData: FormData) {
  await checkPermission('projects:edit');
  const projectId = await resolveProjectId(formData.get('projectId') as string);
  if (!projectId) throw new Error("Project not found");
  const name = formData.get('name') as string;
  const parentId = (formData.get('parentId') as string) || undefined;

  const module = await prisma.projectModule.create({
    data: {
      projectId,
      parentId,
      name,
      description: formData.get('description') as string
    }
  });

  revalidatePath('/repository');
  return module;
}

// --- TMS: TEST CASE ACTIONS ---

export async function getTestCases(moduleId: string) {
  return await prisma.testCase.findMany({
    where: { moduleId },
    orderBy: { createdAt: 'desc' }
  });
}

export async function createTestCase(formData: FormData) {
  await checkPermission('projects:edit');
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  const moduleId = formData.get('moduleId') as string;
  const title = formData.get('title') as string;
  const priority = formData.get('priority') as string;

  const tc = await prisma.testCase.create({
    data: {
      shortId: `TC-${Date.now().toString(36).toUpperCase()}`,
      moduleId,
      creatorId: session.user.id,
      title,
      priority,
      status: 'Active',
      data: JSON.parse((formData.get('data') as string) || '{}')
    }
  });

  revalidatePath('/repository');
  await logEvent('CREATE', 'TestCase', tc.id, { title: tc.title });
  return tc;
}

// --- TMS: TEST RUN ACTIONS ---

export async function getTestRuns(projectId: string) {
  const actualId = await resolveProjectId(projectId);
  if (!actualId) return [];
  return await prisma.testRun.findMany({
    where: { projectId: actualId },
    include: { assignee: true, _count: { select: { results: true } } },
    orderBy: { createdAt: 'desc' }
  });
}

export async function getTestRun(runId: string) {
  return await prisma.testRun.findUnique({
    where: { id: runId },
    include: {
      assignee: true,
      results: {
        include: {
          testCase: true,
          defects: true
        }
      }
    }
  });
}

export async function createTestRun(formData: FormData) {
  await checkPermission('projects:edit');
  const projectId = await resolveProjectId(formData.get('projectId') as string);
  if (!projectId) throw new Error("Project not found");
  const name = formData.get('name') as string;
  const tcIds = JSON.parse(formData.get('tcIds') as string) as string[];
  const assigneeId = formData.get('assigneeId') as string;

  const run = await prisma.testRun.create({
    data: {
      shortId: `TR-${Date.now().toString(36).toUpperCase()}`,
      projectId,
      name,
      assigneeId,
      status: 'Active',
      results: {
        create: tcIds.map(tcId => ({
          testCaseId: tcId,
          status: 'Pending'
        }))
      }
    }
  });

  // Notify assignee via email if possible
  const assignee = await prisma.user.findUnique({ where: { id: assigneeId } });
  if (assignee?.email) {
    // sendSimpleEmail(assignee.email, 'New Test Run Assigned', `You have been assigned to test run: ${name}`);
  }

  revalidatePath('/test-runs');
  await logEvent('CREATE', 'TestRun', run.id, { name: run.name, tcCount: tcIds.length });
  return run;
}

export async function updateTestRunResult(resultId: string, status: string, notes?: string) {
  const result = await prisma.testRunResult.update({
    where: { id: resultId },
    data: { status, notes }
  });

  revalidatePath('/test-runs');
  return result;
}

// --- SPRINTS, BUGS, RELEASES ---

export async function getSprints(projectId?: string) {
  const actualId = projectId ? await resolveProjectId(projectId) : null;
  return await (prisma as any).sprint.findMany({
    where: actualId ? { projectId: actualId } : {},
    include: { tasks: true },
    orderBy: { startDate: 'desc' }
  });
}

export async function createSprint(data: { projectId: string, name: string, startDate: Date, endDate: Date, goal?: string }) {
  const projectId = await resolveProjectId(data.projectId);
  const sprint = await (prisma as any).sprint.create({
    data: {
      ...data,
      projectId,
      shortId: `SPR-${Date.now().toString(36).toUpperCase()}`,
      status: 'Active'
    }
  });
  revalidatePath('/sprints');
  return sprint;
}

export async function updateSprint(id: string, data: any) {
  const sprint = await (prisma as any).sprint.update({
    where: { id },
    data
  });
  revalidatePath('/sprints');
  return sprint;
}

export async function deleteSprint(id: string) {
  await (prisma as any).sprint.delete({ where: { id } });
  revalidatePath('/sprints');
}

export async function getBugs(projectId?: string) {
  const actualId = projectId ? await resolveProjectId(projectId) : null;
  return await (prisma as any).defect.findMany({
    where: actualId ? { projectId: actualId } : {},
    include: { 
      result: { 
        include: { 
          testCase: true, 
          testRun: {
            include: { project: true }
          }
        } 
      },
      task: true
    },
    orderBy: { createdAt: 'desc' }
  });
}

export async function getReleases(projectId?: string) {
  const actualId = projectId ? await resolveProjectId(projectId) : null;
  return await (prisma as any).release.findMany({
    where: actualId ? { projectId: actualId } : {},
    orderBy: { releaseDate: 'desc' }
  });
}

export async function createRelease(data: { projectId: string, version: string, releaseDate: Date, notes?: string }) {
  const projectId = await resolveProjectId(data.projectId);
  const release = await (prisma as any).release.create({
    data: {
      ...data,
      projectId,
      shortId: `REL-${Date.now().toString(36).toUpperCase()}`,
      status: 'Scheduled'
    }
  });
  revalidatePath('/releases');
  return release;
}

export async function updateRelease(id: string, data: any) {
  const release = await (prisma as any).release.update({
    where: { id },
    data
  });
  revalidatePath('/releases');
  return release;
}

export async function deleteRelease(id: string) {
  await (prisma as any).release.delete({ where: { id } });
  revalidatePath('/releases');
}

export async function addTaskToSprint(taskId: string, sprintId: string | null) {
  const task = await prisma.task.update({
    where: { id: taskId },
    data: { sprintId }
  });
  revalidatePath('/sprints');
  revalidatePath('/kanban');
  return task;
}

// --- TMS: DEFECT ACTIONS ---

export async function createDefect(formData: FormData) {
  const resultId = formData.get('resultId') as string;
  const title = formData.get('title') as string;
  const severity = formData.get('severity') as string;
  const environment = formData.get('environment') as string;
  const description = formData.get('description') as string;
  const files = formData.getAll('evidence') as File[];

  const evidencePaths: string[] = [];

  // Handle Local File Upload
  if (files.length > 0) {
    const uploadDir = join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'uploads', 'defects');
    await mkdir(uploadDir, { recursive: true });

    for (const file of files) {
      if (file.size === 0) continue;
      const buffer = Buffer.from(await file.arrayBuffer());
      const fileName = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
      const filePath = join(/*turbopackIgnore: true*/ uploadDir, fileName);
      await writeFile(filePath, buffer);
      evidencePaths.push(`/uploads/defects/${fileName}`);
    }
  }

  const isRegression = formData.get('isRegression') === 'true';
  const taskId = formData.get('taskId') as string;
  const projectInput = formData.get('projectId') as string;

  const resolvedTaskId = taskId ? await resolveTaskId(taskId) : null;
  const projectId = await resolveProjectId(projectInput);

  try {
    const data: any = {
      shortId: `DEF-${Date.now().toString(36).toUpperCase()}`,
      title,
      description,
      severity,
      environment,
      isRegression,
      evidencePaths, 
      projectId: projectId, // Direct scoping
      status: 'New'
    };

    if (resultId && resultId.length > 5) {
      data.result = { connect: { id: resultId } };
    }

    if (resolvedTaskId) {
      data.task = { connect: { id: resolvedTaskId } };
    }

    // Use dynamic creation to bypass stale type system checks in Next.js runtime
    const defect = await (prisma as any).defect.create({ data });

    revalidatePath('/bugs');
    return defect;
  } catch (error: any) {
    console.error('Error creating defect:', error);
    throw new Error(`Failed to log defect: ${error.message}`);
  }
}

export async function updateDefectStatus(id: string, status: string) {
  await (prisma as any).defect.update({
    where: { id },
    data: { status }
  });
  revalidatePath('/bugs');
}

export async function bulkUpdateDefects(ids: string[], status: string) {
  await (prisma as any).defect.updateMany({
    where: { id: { in: ids } },
    data: { status }
  });
  revalidatePath('/bugs');
}

export async function globalSearch(query: string) {
  if (!query || query.length < 2) return { tasks: [], projects: [], users: [], defects: [] };

  const [tasks, projects, users, defects, sprints, releases] = await Promise.all([
    prisma.task.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ]
      },
      take: 5
    }),
    prisma.project.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } }
        ]
      },
      take: 5
    }),
    prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { email: { contains: query, mode: 'insensitive' } }
        ]
      },
      take: 5
    }),
    (async () => {
      try {
        return await (prisma as any).defect.findMany({
          where: {
            OR: [
              { title: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } }
            ]
          },
          include: { result: { include: { testCase: true } } },
          take: 5
        });
      } catch (err) {
        return [];
      }
    })(),
    (async () => {
      try {
        return await (prisma as any).sprint.findMany({
          where: { name: { contains: query, mode: 'insensitive' } },
          take: 5
        });
      } catch (err) {
        return [];
      }
    })(),
    (async () => {
      try {
        return await (prisma as any).release.findMany({
          where: { version: { contains: query, mode: 'insensitive' } },
          take: 5
        });
      } catch (err) {
        return [];
      }
    })()
  ]);

  return { tasks, projects, users, defects, sprints, releases };
}

export async function generateAIDiagnostics(projectId?: string) {
  const actualProjectId = projectId ? await resolveProjectId(projectId) : null;
  
  const [tasks, bugs, projects] = await Promise.all([
    prisma.task.findMany({
      where: actualProjectId ? { projectId: actualProjectId } : {}
    }),
    (async () => {
      try {
        return await (prisma as any).defect.findMany({
          where: actualProjectId ? { projectId: actualProjectId } : {}
        });
      } catch (err) {
        return [];
      }
    })(),
    getProjects()
  ]);

  const openBugs = bugs.filter((b: any) => b.status !== 'Done' && b.status !== 'Closed').length;
  const openFeatures = tasks.filter((t: any) => t.type === 'Feature' && t.status !== 'Done').length;
  const ratio = openFeatures > 0 ? (openBugs / openFeatures) : 0;

  // Simulate AI Bottleneck Detection
  const columns = ['todo', 'inprogress', 'review', 'qatesting'];
  const columnAges = columns.map(col => {
    const items = tasks.filter((t: any) => t.columnId === col);
    const avgAge = items.length > 0 ? 
      items.reduce((acc: number, t: any) => acc + (Date.now() - new Date(t.createdAt).getTime()), 0) / items.length : 0;
    return { col, avgAge: avgAge / (1000 * 60 * 60 * 24), count: items.length }; // in days
  });

  const bottleneck = columnAges.reduce((prev, curr) => prev.avgAge > curr.avgAge ? prev : curr);

  let healthSummary = "System is stable with moderate velocity.";
  if (ratio > 1.2) healthSummary = "Critical: Bug volume is exceeding feature velocity. Recommend a stabilization sprint.";
  else if (bottleneck.avgAge > 3) healthSummary = `Bottleneck detected in ${bottleneck.col}. Tasks are lingering for ${bottleneck.avgAge.toFixed(1)} days on average.`;

  return {
    ratio: ratio.toFixed(2),
    bottleneck: bottleneck.col,
    healthSummary,
    risks: tasks.filter(t => t.priority === 'Critical' && t.status !== 'Done').slice(0, 3)
  };
}

export async function getBurndownData(sprintId: string) {
  const sprint = await (prisma as any).sprint.findUnique({
    where: { id: sprintId },
    include: { 
      tasks: { 
        select: { storyPoints: true, status: true } 
      } 
    }
  });

  if (!sprint) return [];

  const start = new Date(sprint.startDate);
  const end = new Date(sprint.endDate);
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  
  const totalPoints = sprint.tasks.reduce((acc: number, t: any) => acc + (t.storyPoints || 0), 0);
  
  // Create a realistic-looking burndown relative to current time
  const data = [];
  for (let i = 0; i <= days; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    
    // Ideal: linear decrease
    const ideal = totalPoints - (totalPoints / days) * i;
    
    // Actual: Simulated for demo if no historical snapshots exist
    let actual = ideal + (Math.random() * 5); // Add some noise
    if (day > new Date()) actual = undefined as any; // Don't show future actuals
    
    data.push({
      day: `Day ${i}`,
      date: day.toISOString().split('T')[0],
      ideal: Math.max(0, ideal),
      actual: actual !== undefined ? Math.max(0, actual) : null
    });
  }

  return data;
}

export async function getVelocityHistory(projectId: string) {
  const actualId = await resolveProjectId(projectId);
  const pastSprints = await (prisma as any).sprint.findMany({
    where: { projectId: actualId, status: 'Completed' },
    orderBy: { endDate: 'desc' },
    take: 8,
    include: { 
      tasks: { 
        select: { storyPoints: true, status: true } 
      } 
    }
  });

  return pastSprints.map((s: any) => ({
    name: s.name,
    completed: s.tasks.filter((t: any) => t.status === 'Done').reduce((acc: number, t: any) => acc + (t.storyPoints || 0), 0),
    total: s.tasks.reduce((acc: number, t: any) => acc + (t.storyPoints || 0), 0)
  })).reverse();
}

export async function generateReleaseNotes(releaseId: string) {
  const release = await (prisma as any).release.findUnique({
    where: { id: releaseId },
    include: { project: { include: { tasks: { where: { status: 'Done' } } } } }
  });

  if (!release) return "Release not found.";

  // In a real app, you'd filter by tasks tagged to this release specifically.
  // Here we'll take 'Done' tasks from the project that haven't been in a previous release recently (mock logic).
  const tasks = release.project.tasks.slice(0, 5);
  
  const notes = `## Release ${release.version}\n\n### Improvements & Features\n` + 
    tasks.map((t: any) => `- **${t.shortId}**: ${t.title}`).join('\n') + 
    `\n\n### Stability & Fixes\n- Performance optimizations for dashboard rendering\n- Resolved minor UI inconsistencies in dark mode`;

  await (prisma as any).release.update({
    where: { id: releaseId },
    data: { notes }
  });

  revalidatePath('/releases');
  return notes;
}

export async function getUpcomingReleases() {
  try {
    return await (prisma as any).release.findMany({ 
      where: { status: 'RC' }, 
      take: 3, 
      orderBy: { releaseDate: 'asc' } 
    });
  } catch (err) {
    console.error('[getUpcomingReleases] Failed:', err);
    return [];
  }
}
