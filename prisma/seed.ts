import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const engineering = await prisma.department.upsert({
    where: { code: 'ENG' },
    update: { name: 'Engineering' },
    create: { code: 'ENG', name: 'Engineering' },
  });

  const profile = await prisma.userProfile.upsert({
    where: { supabaseUserId: 'local-system-admin' },
    update: { email: 'admin@example.test', role: UserRole.SYSTEM_ADMIN },
    create: {
      supabaseUserId: 'local-system-admin',
      email: 'admin@example.test',
      role: UserRole.SYSTEM_ADMIN,
    },
  });

  const employee = await prisma.employee.upsert({
    where: { employeeNumber: 'E0001' },
    update: {
      familyName: '管理',
      givenName: '太郎',
      isActive: true,
      userProfile: { connect: { id: profile.id } },
    },
    create: {
      employeeNumber: 'E0001',
      familyName: '管理',
      givenName: '太郎',
      userProfile: { connect: { id: profile.id } },
    },
  });

  await prisma.employeeDepartment.upsert({
    where: {
      employeeId_departmentId_validFrom: {
        employeeId: employee.id,
        departmentId: engineering.id,
        validFrom: new Date('2026-01-01T00:00:00.000Z'),
      },
    },
    update: { validTo: null },
    create: {
      employeeId: employee.id,
      departmentId: engineering.id,
      validFrom: new Date('2026-01-01T00:00:00.000Z'),
    },
  });

  console.log('Seeded local system administrator E0001.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
