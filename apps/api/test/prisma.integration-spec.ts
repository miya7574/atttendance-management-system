import { randomUUID } from 'node:crypto';
import { Prisma, PrismaClient, UserRole } from '@prisma/client';
import { AuditService } from '../src/audit/audit.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { RequestRepository } from '../src/requests/request.repository';
import { RequestService } from '../src/requests/request.service';

describe('Prisma PostgreSQL integration', () => {
  const prisma = new PrismaClient();
  const suffix = randomUUID();
  const profileId = `profile-${suffix}`;
  const employeeId = `employee-${suffix}`;
  const employeeNumber = `T-${suffix.slice(0, 8)}`;

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.attendance.deleteMany({ where: { employeeId } });
    await prisma.employee.deleteMany({ where: { id: employeeId } });
    await prisma.userProfile.deleteMany({ where: { id: profileId } });
    await prisma.$disconnect();
  });

  it('applies the seed and enforces one attendance per employee and work date', async () => {
    await expect(
      prisma.employee.findUnique({
        where: { employeeNumber: 'E0001' },
        include: { userProfile: true },
      }),
    ).resolves.toMatchObject({
      employeeNumber: 'E0001',
      userProfile: { role: UserRole.SYSTEM_ADMIN },
    });

    await prisma.userProfile.create({
      data: {
        id: profileId,
        supabaseUserId: `test-sub-${suffix}`,
        email: `test-${suffix}@example.test`,
      },
    });
    await prisma.employee.create({
      data: {
        id: employeeId,
        employeeNumber,
        familyName: 'Test',
        givenName: 'Employee',
        userProfileId: profileId,
      },
    });

    const workDate = new Date('2030-01-01T00:00:00.000Z');
    await prisma.attendance.create({
      data: { employeeId, workDate, checkedInAt: new Date('2030-01-01T00:00:00.000Z') },
    });

    await expect(
      prisma.attendance.create({
        data: { employeeId, workDate, checkedInAt: new Date('2030-01-01T00:01:00.000Z') },
      }),
    ).rejects.toMatchObject({
      code: 'P2002',
    } satisfies Partial<Prisma.PrismaClientKnownRequestError>);
  });

  it('rolls back an interactive transaction and supports stable cursor pagination', async () => {
    const rollbackCode = `ROLLBACK-${suffix}`;
    await expect(
      prisma.$transaction(async (transaction) => {
        await transaction.department.create({
          data: { code: rollbackCode, name: 'Rollback test' },
        });
        throw new Error('Intentional rollback');
      }),
    ).rejects.toThrow('Intentional rollback');
    await expect(prisma.department.count({ where: { code: rollbackCode } })).resolves.toBe(0);

    await prisma.attendance.create({
      data: {
        employeeId,
        workDate: new Date('2030-01-02T00:00:00.000Z'),
        checkedInAt: new Date('2030-01-02T00:00:00.000Z'),
      },
    });

    const firstPage = await prisma.attendance.findMany({
      where: { employeeId },
      orderBy: [{ workDate: 'desc' }, { id: 'desc' }],
      take: 1,
    });
    const secondPage = await prisma.attendance.findMany({
      where: { employeeId },
      orderBy: [{ workDate: 'desc' }, { id: 'desc' }],
      cursor: { id: firstPage[0]!.id },
      skip: 1,
      take: 1,
    });

    expect(firstPage).toHaveLength(1);
    expect(secondPage).toHaveLength(1);
    expect(secondPage[0]!.id).not.toBe(firstPage[0]!.id);
  });

  it('persists a request and its approval as related auditable records', async () => {
    const approver = await prisma.employee.findUniqueOrThrow({
      where: { employeeNumber: 'E0001' },
    });
    const overtime = await prisma.overtimeRequest.create({
      data: {
        employeeId,
        workDate: new Date('2030-01-03T00:00:00.000Z'),
        requestedMinutes: 60,
        reason: 'Integration-test overtime',
      },
    });

    await prisma.$transaction(async (transaction) => {
      await transaction.overtimeRequest.update({
        where: { id: overtime.id },
        data: { status: 'APPROVED' },
      });
      await transaction.approval.create({
        data: {
          targetType: 'OVERTIME',
          targetId: overtime.id,
          approverEmployeeId: approver.id,
          status: 'APPROVED',
        },
      });
    });

    await expect(
      prisma.approval.findUnique({
        where: { targetType_targetId: { targetType: 'OVERTIME', targetId: overtime.id } },
      }),
    ).resolves.toMatchObject({ status: 'APPROVED', approverEmployeeId: approver.id });

    await prisma.approval.deleteMany({ where: { targetId: overtime.id } });
    await prisma.overtimeRequest.delete({ where: { id: overtime.id } });
  });

  it('rolls back a business mutation together with its audit record', async () => {
    const rollbackCode = `AUDIT-ROLLBACK-${suffix}`;
    let departmentId: string | undefined;
    await expect(
      prisma.$transaction(async (transaction) => {
        const department = await transaction.department.create({
          data: { code: rollbackCode, name: 'Audit rollback test' },
        });
        departmentId = department.id;
        await transaction.auditLog.create({
          data: {
            actorId: profileId,
            action: 'CREATE',
            targetType: 'DEPARTMENT',
            targetId: department.id,
            metadata: { changedFields: ['code', 'name'] },
          },
        });
        throw new Error('Intentional audit rollback');
      }),
    ).rejects.toThrow('Intentional audit rollback');

    await expect(prisma.department.count({ where: { code: rollbackCode } })).resolves.toBe(0);
    await expect(
      prisma.auditLog.count({ where: { targetId: departmentId ?? 'missing' } }),
    ).resolves.toBe(0);
  });

  it('walks all pending request types without gaps across cursor pages', async () => {
    const workDate = new Date('2030-03-01T00:00:00.000Z');
    await prisma.attendance.createMany({
      data: Array.from({ length: 101 }, (_, index) => ({
        employeeId,
        workDate: new Date(workDate.getTime() + index * 86_400_000),
        checkedInAt: new Date(workDate.getTime() + index * 86_400_000),
      })),
    });
    const attendances = await prisma.attendance.findMany({
      where: { employeeId, workDate: { gte: workDate } },
      orderBy: { workDate: 'asc' },
      select: { id: true },
    });
    await prisma.attendanceCorrectionRequest.createMany({
      data: Array.from({ length: 101 }, (_, index) => ({
        employeeId,
        attendanceId: attendances[index]!.id,
        reason: `Correction ${index}`,
      })),
    });
    await prisma.overtimeRequest.createMany({
      data: Array.from({ length: 101 }, (_, index) => ({
        employeeId,
        workDate: new Date(workDate.getTime() + index * 86_400_000),
        requestedMinutes: 60,
        reason: `Overtime ${index}`,
      })),
    });
    await prisma.leaveRequest.createMany({
      data: Array.from({ length: 101 }, (_, index) => ({
        employeeId,
        leaveType: 'PAID' as const,
        startsOn: new Date(workDate.getTime() + index * 86_400_000),
        endsOn: new Date(workDate.getTime() + index * 86_400_000),
        days: 1,
        reason: `Leave ${index}`,
      })),
    });

    const service = new RequestService(
      prisma as unknown as PrismaService,
      new RequestRepository(prisma as unknown as PrismaService),
      new AuditService(),
    );
    const ids: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await service.listPending(cursor, 50);
      ids.push(...page.items.map((item) => item.request.id));
      cursor = page.nextCursor ?? undefined;
    } while (cursor);

    expect(ids).toHaveLength(303);
    expect(new Set(ids).size).toBe(303);
    await prisma.attendanceCorrectionRequest.deleteMany({ where: { employeeId } });
    await prisma.overtimeRequest.deleteMany({ where: { employeeId } });
    await prisma.leaveRequest.deleteMany({ where: { employeeId } });
    await prisma.attendance.deleteMany({ where: { employeeId, workDate: { gte: workDate } } });
  });

  it('keeps employee membership history relational and searchable', async () => {
    const department = await prisma.department.create({
      data: { code: `T-${suffix.slice(0, 10)}`, name: 'Integration Department' },
    });
    const validFrom = new Date('2030-02-01T00:00:00.000Z');
    await prisma.employeeDepartment.create({
      data: { employeeId, departmentId: department.id, validFrom },
    });

    await expect(
      prisma.employee.findUnique({
        where: { id: employeeId },
        include: { departmentMemberships: { include: { department: true } } },
      }),
    ).resolves.toMatchObject({
      id: employeeId,
      departmentMemberships: [{ department: { id: department.id, code: department.code } }],
    });

    await prisma.employeeDepartment.deleteMany({
      where: { employeeId, departmentId: department.id },
    });
    await prisma.department.delete({ where: { id: department.id } });
  });
});
