import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export type PermissionKey = 
  | 'projects:view'
  | 'projects:create'
  | 'projects:edit'
  | 'projects:delete'
  | 'tasks:view'
  | 'tasks:create'
  | 'tasks:edit'
  | 'tasks:delete'
  | 'team:view'
  | 'team:invite'
  | 'team:manage_roles';

export async function hasPermission(permission: PermissionKey): Promise<boolean> {
  const session = await getSession();
  if (!session) return false;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      role: {
        include: {
          permissions: true
        }
      }
    }
  });

  if (!user || !user.role) return false;

  return user.role.permissions.some(p => p.key === permission);
}

export async function checkPermission(permission: PermissionKey) {
  const hasPerm = await hasPermission(permission);
  if (!hasPerm) {
    throw new Error(`Unauthorized: Missing permission ${permission}`);
  }
}

export async function getUserPermissions(): Promise<string[]> {
  const session = await getSession();
  if (!session) return [];

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      role: {
        include: {
          permissions: true
        }
      }
    }
  });

  if (!user || !user.role) return [];

  return user.role.permissions.map(p => p.key);
}
