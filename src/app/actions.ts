'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { compare, hash } from 'bcryptjs';
import prisma from '@/lib/prisma';
import { login as setSession, logout as clearSession, getSession } from '@/lib/auth';
import { User, Project, Task, Epic, Milestone, Comment, Log } from '@/types';

// Helper to resolve short_id to UUID if necessary
async function resolveProjectId(id: string): Promise<string> {
  if (!id) return id;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return id;
  if (!id.includes('-') || id.length < 10) return id; // Not a typical UUID or ShortID we expect

  const supabase = await getSupabase();
  const { data } = await supabase
    .from('projects')
    .select('id')
    .eq('short_id', id.toUpperCase())
    .single();
  return data?.id || id;
}

async function resolveTaskId(id: string): Promise<string> {
  if (!id) return id;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return id;
  
  const supabase = await getSupabase();
  const { data } = await supabase
    .from('tasks')
    .select('id')
    .eq('short_id', id.toUpperCase())
    .single();
  return data?.id || id;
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

export async function loginUser(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const supabase = await getSupabase();
  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email.trim())
    .single();

  if (error || !user) {
    throw new Error('Invalid email or password');
  }

  const isValid = await compare(password, user.password_hash);
  if (!isValid) {
    throw new Error('Invalid email or password');
  }

  await setSession(user);
  redirect('/');
}

export async function registerUser(formData: FormData) {
  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const supabase = await getSupabase();
  
  // Check if exists
  const { data: existing } = await supabase.from('users').select('id').eq('email', email.trim()).single();
  if (existing) {
    throw new Error('User already exists');
  }

  const passwordHash = await hash(password, 10);
  const { data: user, error } = await supabase.from('users').insert({
    id: crypto.randomUUID(), // Explicitly provide UUID
    short_id: `USR-${Date.now().toString(36).toUpperCase()}`,
    name,
    email: email.trim(),
    password_hash: passwordHash,
    role: email === 'vishunvishwakarma90211@gmail.com' ? 'Superuser' : 'Member',
    status: 'Active'
  }).select().single();

  if (error) throw new Error(error.message);

  await setSession(user);
  redirect('/');
}

export async function getUser() {
  const session = await getSession();
  if (!session) return null;

  const supabase = await getSupabase();
  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', session.user.id)
    .single();

  if (!profile) return null;

  return { ...session.user, profile };
}

// --- PROJECT ACTIONS ---

export async function getProjects(): Promise<(Project & { _count?: { tasks: number, epics: number } })[]> {
  const supabase = await getSupabase();
  // 1. Fetch Projects
  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (projectsError || !projects) {
    console.error('[getProjects] Error fetching projects:', projectsError?.message);
    return [];
  }

  // 2. Fetch Tasks and Epics metadata to group in memory (avoids missing relationship errors)
  const [{ data: tasks }, { data: epics }] = await Promise.all([
    supabase.from('tasks').select('project_id'),
    supabase.from('epics').select('project_id')
  ]);

  // 3. Map counts
  return projects.map((p: any) => ({
    ...p,
    _count: {
      tasks: (tasks || []).filter((t: any) => t.project_id === p.id).length,
      epics: (epics || []).filter((e: any) => e.project_id === p.id).length
    }
  }));
}

export async function getProject(id: string): Promise<Project | null> {
  const supabase = await getSupabase();
  // Try UUID first
  let { data, error } = await supabase
    .from('projects')
    .select('*, tasks(*)')
    .eq('id', id)
    .single();

  if (error || !data) {
    // Try short_id
    ({ data, error } = await supabase
      .from('projects')
      .select('*, tasks(*)')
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

export async function getTeamMembers(): Promise<User[]> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('name', { ascending: true });
  if (error) { console.error('[getTeamMembers]', error.message); return []; }
  return (data as any) || [];
}

export async function createTeamMember(formData: FormData) {
  const supabase = await getSupabase();
  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const role = formData.get('role') as string;
  const status = (formData.get('status') as string) || 'Active';
  const imgUrl = (formData.get('imgUrl') as string) || null;

  const { error } = await supabase.from('users').insert({
    short_id: `USR-${Date.now().toString(36).toUpperCase()}`,
    name,
    email,
    role,
    status,
    img_url: imgUrl,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/team');
  revalidatePath('/resources');
}

export async function updateTeamMember(id: string, formData: FormData) {
  const supabase = await getSupabase();
  const name = formData.get('name') as string;
  const role = formData.get('role') as string;
  const status = formData.get('status') as string;

  const { error } = await supabase.from('users').update({
    name,
    role,
    status,
  }).eq('id', id);

  if (error) throw new Error(error.message);
  revalidatePath('/team');
}

export async function deleteTeamMember(id: string) {
  const supabase = await getSupabase();
  const { error } = await supabase.from('users').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/team');
}

// --- INVENTORY ACTIONS ---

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

export async function getTasks(projectId?: string): Promise<Task[]> {
  const supabase = await getSupabase();
  let query = supabase
    .from('tasks')
    .select('*, subtasks(*)');
    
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
  const title = formData.get('title') as string;
  const status = formData.get('status') as string;
  const priority = formData.get('priority') as string;
  const assignee = (formData.get('assignee') as string) || null;
  const type = (formData.get('type') as string) || 'Feature';
  const columnId = (formData.get('columnId') as string) || 'todo';
  const rawProjectId = (formData.get('projectId') as string) || null;
  const projectId = rawProjectId ? await resolveProjectId(rawProjectId) : null;
  const rawEpicId = (formData.get('epicId') as string) || null;
  const epicId = rawEpicId ? await resolveProjectId(rawEpicId) : null; // resolveEpicId if needed
  const storyPoints = parseInt(formData.get('storyPoints') as string) || 0;
  const prLink = (formData.get('prLink') as string) || null;
  const environment = (formData.get('environment') as string) || null;
  const severity = (formData.get('severity') as string) || null;
  const reproSteps = (formData.get('reproSteps') as string) || null;
  const acceptanceCriteria = (formData.get('acceptanceCriteria') as string) || null;

  const { error } = await supabase.from('tasks').insert({
    short_id: `TSK-${Date.now().toString(36).toUpperCase()}`,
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

  const updateData: Partial<Task> = {
    title,
    status,
    priority,
    assignee,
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
      column_id: columnId,
      status: status
    })
    .eq('id', taskId);
    
  if (error) {
    throw new Error(error.message);
  }
  
  revalidatePath('/kanban');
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
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) { console.error('[getLogs]', error.message); return []; }
  return data || [];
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
