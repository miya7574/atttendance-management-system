import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ApprovalTargetType, type LeaveRequest, type OvertimeRequest } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { RequestRepository } from './request.repository';
import { RequestService } from './request.service';

function makeService(repository: Partial<RequestRepository>) {
  const transaction = {};
  const prisma = {
    $transaction: jest.fn(async (callback: (client: unknown) => unknown) => callback(transaction)),
  } as unknown as PrismaService;
  const auditService = {
    record: jest.fn().mockResolvedValue(undefined),
  } as unknown as AuditService;
  return {
    service: new RequestService(prisma, repository as RequestRepository, auditService),
    auditService,
  };
}

describe('RequestService', () => {
  it('rejects a correction for another employee attendance', async () => {
    const { service } = makeService({
      findAttendanceForEmployee: jest.fn().mockResolvedValue(null),
    });

    await expect(
      service.createCorrection('employee-1', 'profile-1', {
        attendanceId: 'attendance-2',
        reason: 'Corrected time',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a leave whose end precedes its start', async () => {
    const { service } = makeService({});

    expect(() =>
      service.createLeave('employee-1', 'profile-1', {
        leaveType: 'PAID',
        startsOn: '2030-01-03',
        endsOn: '2030-01-02',
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects self approval before writing an approval or audit record', async () => {
    const { service, auditService } = makeService({
      decide: jest.fn().mockResolvedValue({ selfApproval: true }),
    });

    await expect(
      service.decide(
        'employee-1',
        'profile-1',
        ApprovalTargetType.OVERTIME,
        'request-1',
        'APPROVED',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(auditService.record).not.toHaveBeenCalled();
  });

  it('audits a successful approval using the user profile actor', async () => {
    const { service, auditService } = makeService({
      decide: jest.fn().mockResolvedValue({ selfApproval: false, request: {}, approval: {} }),
    });

    await service.decide(
      'employee-1',
      'profile-1',
      ApprovalTargetType.OVERTIME,
      'request-1',
      'APPROVED',
    );

    expect(auditService.record).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ actorId: 'profile-1', action: 'APPROVE' }),
    );
  });

  it('sorts pending requests across types and returns an opaque cursor', async () => {
    const makeRequest = (id: string, createdAt: string) =>
      ({ id, createdAt: new Date(createdAt) }) as unknown as OvertimeRequest;
    const correction = makeRequest('correction-1', '2030-01-01T00:00:00.000Z');
    const overtime = makeRequest('overtime-1', '2030-01-01T00:01:00.000Z');
    const leave = {
      id: 'leave-1',
      createdAt: new Date('2030-01-01T00:02:00.000Z'),
    } as unknown as LeaveRequest;
    const { service } = makeService({
      listPending: jest.fn().mockResolvedValue([[correction], [overtime], [leave]]),
    });

    const result = await service.listPending(undefined, 2);

    expect(result.items.map((item) => item.request.id)).toEqual(['correction-1', 'overtime-1']);
    expect(result.nextCursor).toEqual(expect.any(String));
  });
});
