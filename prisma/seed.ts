import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const PERMISSIONS = [
  { code: 'user.read', description: 'Read user management records' },
  { code: 'user.update', description: 'Update user management fields' },
  { code: 'user.ban', description: 'Suspend or ban a user account' },
  { code: 'user.assign_role', description: 'Assign roles to a user' },
  { code: 'session.read', description: 'Read session records' },
  { code: 'session.revoke', description: 'Revoke a session' },
  { code: 'audit_log.read', description: 'Read security audit records' },
  { code: 'role.read', description: 'Read role catalog and mappings' },
  { code: 'permission.read', description: 'Read permission catalog' },
] as const;

const ROLES = [
  {
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Full system administration',
  },
  {
    code: 'ADMIN',
    name: 'Admin',
    description: 'User and security administration',
  },
  { code: 'STAFF', name: 'Staff', description: 'Limited operational access' },
  {
    code: 'CUSTOMER',
    name: 'Customer',
    description: 'Default customer access',
  },
] as const;

const ROLE_PERMISSION_CODES = {
  SUPER_ADMIN: PERMISSIONS.map((permission) => permission.code),
  ADMIN: [
    'user.read',
    'user.update',
    'user.ban',
    'session.read',
    'session.revoke',
    'audit_log.read',
    'role.read',
    'permission.read',
  ],
  STAFF: ['user.read'],
  CUSTOMER: [],
} as const;

function assertConfirmedNonProductionTarget(databaseUrl: string): void {
  const nodeEnvironment = process.env.NODE_ENV;
  const confirmation = process.env.AUTH_SEED_CONFIRMATION;
  const target = new URL(databaseUrl);
  const databaseName = target.pathname.replace(/^\//, '');
  const expectedConfirmation = `NON_PRODUCTION:${target.host}/${databaseName}`;

  if (nodeEnvironment !== 'development' && nodeEnvironment !== 'test') {
    throw new Error(
      'Auth seed is permitted only when NODE_ENV is development or test',
    );
  }
  if (!confirmation || confirmation !== expectedConfirmation) {
    throw new Error(
      'Set AUTH_SEED_CONFIRMATION to the verified non-production database target before seeding',
    );
  }
}

async function seedAuthCatalog(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to seed the Auth catalog');
  }
  assertConfirmedNonProductionTarget(databaseUrl);

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    await prisma.$transaction(
      async (transaction) => {
        const permissions = new Map<string, string>();
        for (const permission of PERMISSIONS) {
          const record = await transaction.permission.upsert({
            where: { code: permission.code },
            update: { description: permission.description },
            create: permission,
          });
          permissions.set(record.code, record.id);
        }

        const roles = new Map<string, string>();
        for (const role of ROLES) {
          const record = await transaction.role.upsert({
            where: { code: role.code },
            update: {
              name: role.name,
              description: role.description,
              isSystem: true,
            },
            create: { ...role, isSystem: true },
          });
          roles.set(record.code, record.id);
        }

        for (const role of ROLES) {
          const roleId = roles.get(role.code);
          if (!roleId)
            throw new Error('Seeded role was not returned by Prisma');

          for (const permissionCode of ROLE_PERMISSION_CODES[role.code]) {
            const permissionId = permissions.get(permissionCode);
            if (!permissionId) {
              throw new Error('Seeded permission was not returned by Prisma');
            }

            await transaction.rolePermission.upsert({
              where: {
                roleId_permissionId: { roleId, permissionId },
              },
              update: {},
              create: { roleId, permissionId },
            });
          }
        }
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

await seedAuthCatalog();
