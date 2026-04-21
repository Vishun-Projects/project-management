import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  console.log('Start seeding...')

  // 1. Create Permissions
  const permissions = [
    { key: 'projects:view', name: 'View Projects' },
    { key: 'projects:create', name: 'Create Projects' },
    { key: 'projects:edit', name: 'Edit Projects' },
    { key: 'projects:delete', name: 'Delete Projects' },
    { key: 'tasks:view', name: 'View Tasks' },
    { key: 'tasks:create', name: 'Create Tasks' },
    { key: 'tasks:edit', name: 'Edit Tasks' },
    { key: 'tasks:delete', name: 'Delete Tasks' },
    { key: 'team:view', name: 'View Team' },
    { key: 'team:invite', name: 'Invite Users' },
    { key: 'team:manage_roles', name: 'Manage Roles' },
  ]

  const createdPermissions = []
  for (const p of permissions) {
    const cp = await prisma.permission.upsert({
      where: { key: p.key },
      update: {},
      create: p,
    })
    createdPermissions.push(cp)
  }

  console.log(`Created ${createdPermissions.length} permissions`)

  // 2. Define Roles and their Permissions
  const roles = [
    {
      name: 'Superuser',
      description: 'Full system access',
      permissions: permissions.map(p => p.key),
    },
    {
      name: 'Admin',
      description: 'Organization administration',
      permissions: permissions.map(p => p.key),
    },
    {
      name: 'Manager',
      description: 'Project and team management',
      permissions: [
        'projects:view', 'projects:edit', 'tasks:view', 'tasks:create', 'tasks:edit', 'tasks:delete', 'team:view', 'team:invite'
      ],
    },
    {
      name: 'Developer',
      description: 'Technical implementation',
      permissions: [
        'projects:view', 'tasks:view', 'tasks:create', 'tasks:edit', 'tasks:delete', 'team:view'
      ],
    },
    {
      name: 'QA',
      description: 'Quality assurance and testing',
      permissions: [
        'projects:view', 'tasks:view', 'tasks:edit', 'team:view'
      ],
    },
    {
      name: 'Member',
      description: 'General contributor',
      permissions: [
        'projects:view', 'tasks:view', 'team:view'
      ],
    },
    {
      name: 'Viewer',
      description: 'Read-only access',
      permissions: [
        'projects:view', 'tasks:view'
      ],
    },
  ]

  for (const roleData of roles) {
    await prisma.role.upsert({
      where: { name: roleData.name },
      update: {
        description: roleData.description,
        permissions: {
          set: (await prisma.permission.findMany({
            where: {
              key: { in: roleData.permissions }
            }
          })).map(p => ({ id: p.id }))
        }
      },
      create: {
        name: roleData.name,
        description: roleData.description,
        permissions: {
          connect: (await prisma.permission.findMany({
            where: {
              key: { in: roleData.permissions }
            }
          })).map(p => ({ id: p.id }))
        }
      },
    })
  }

  console.log(`Created ${roles.length} roles`)

  // 3. Update existing Superuser
  const superuserRole = await prisma.role.findUnique({ where: { name: 'Superuser' } })
  const memberRole = await prisma.role.findUnique({ where: { name: 'Member' } })

  if (superuserRole) {
    const updated = await prisma.user.updateMany({
      where: { email: 'vishunvishwakarma90211@gmail.com' },
      data: { roleId: superuserRole.id }
    })
    console.log(`Updated ${updated.count} users to Superuser`)

    if (memberRole) {
      const remaining = await prisma.user.updateMany({
        where: { roleId: null },
        data: { roleId: memberRole.id }
      })
      console.log(`Updated ${remaining.count} users to Member`)
    }
  }

  console.log('Seeding finished.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
