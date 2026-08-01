import { ConflictException, NotFoundException } from '@nestjs/common';
import { AttendanceStatus, type Attendance, type Break } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttendanceRepository } from './attendance.repository';
import { AttendanceService } from './attendance.service';

const now = new Date('2030-01-02T01:00:00.000Z');

function makeAttendance(overrides: Partial<Attendance> = {}): Attendance & { breaks: Break[] } {
  return {
    id: 'attendance-1',
    employeeId: 'employee-1',
    workDate: new Date('2030-01-02T00:00:00.000Z'),
    status: AttendanceStatus.WORKING,
    checkedInAt: new Date('2030-01-02T00:00:00.000Z'),
    checkedOutAt: null,
    createdAt: new Date('2030-01-02T00:00:00.000Z'),
    updatedAt: new Date('2030-01-02T00:00:00.000Z'),
    breaks: [],
    ...overrides,
  };
}

function makeService(repository: Partial<AttendanceRepository>) {
  const transaction = {};
  const prisma = {
    $transaction: jest.fn(async (callback: (client: unknown) => unknown) => callback(transaction)),
  } as unknown as PrismaService;
  const auditService = {
    record: jest.fn().mockResolvedValue(undefined),
  } as unknown as AuditService;
  const service = new AttendanceService(prisma, repository as AttendanceRepository, auditService);
  return { service, auditService };
}

describe('AttendanceService', () => {
  it('records check-in and audit data in the same transaction', async () => {
    const attendance = makeAttendance();
    const { service, auditService } = makeService({
      findDaily: jest.fn().mockResolvedValue(null),
      createCheckIn: jest.fn().mockResolvedValue(attendance),
    });

    await expect(service.checkIn('employee-1', 'profile-1', now)).resolves.toBe(attendance);
    expect(auditService.record).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        actorId: 'profile-1',
        action: 'CHECK_IN',
        targetId: 'attendance-1',
      }),
    );
  });

  it('rejects duplicate check-in', async () => {
    const { service } = makeService({ findDaily: jest.fn().mockResolvedValue(makeAttendance()) });

    await expect(service.checkIn('employee-1', 'profile-1', now)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rejects starting a second break', async () => {
    const { service } = makeService({
      findDaily: jest.fn().mockResolvedValue(makeAttendance()),
      findOpenBreak: jest.fn().mockResolvedValue({ id: 'break-1' }),
    });

    await expect(service.startBreak('employee-1', 'profile-1', now)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rejects ending a break from a non-break state', async () => {
    const { service } = makeService({
      findDaily: jest.fn().mockResolvedValue(makeAttendance({ status: AttendanceStatus.WORKING })),
    });

    await expect(service.endBreak('employee-1', 'profile-1', now)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rejects checkout while a break is active', async () => {
    const { service } = makeService({
      findDaily: jest.fn().mockResolvedValue(makeAttendance({ status: AttendanceStatus.ON_BREAK })),
    });

    await expect(service.checkOut('employee-1', 'profile-1', now)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns not found when no attendance exists for break operations', async () => {
    const { service } = makeService({ findDaily: jest.fn().mockResolvedValue(null) });

    await expect(service.startBreak('employee-1', 'profile-1', now)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
