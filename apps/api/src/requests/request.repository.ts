import { Injectable } from '@nestjs/common';
import { ApprovalTargetType, type LeaveType, type Prisma, RequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { PendingCursor } from './pending-pagination';

type DatabaseClient = PrismaService | Prisma.TransactionClient;
type PendingCursorFilter = {
  OR: Array<
    | { createdAt: { gt: Date } }
    | { createdAt: Date; id: { gt: string } }
    | { createdAt: Date; id: string }
  >;
};

@Injectable()
export class RequestRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAttendanceForEmployee(
    employeeId: string,
    attendanceId: string,
    client: DatabaseClient = this.prisma,
  ) {
    return client.attendance.findFirst({ where: { id: attendanceId, employeeId } });
  }

  createCorrection(
    client: DatabaseClient,
    employeeId: string,
    dto: {
      attendanceId: string;
      requestedCheckIn?: Date;
      requestedCheckOut?: Date;
      reason: string;
    },
  ) {
    return client.attendanceCorrectionRequest.create({
      data: { employeeId, ...dto },
    });
  }

  createOvertime(
    client: DatabaseClient,
    employeeId: string,
    dto: { workDate: Date; requestedMinutes: number; reason: string },
  ) {
    return client.overtimeRequest.create({ data: { employeeId, ...dto } });
  }

  createLeave(
    client: DatabaseClient,
    employeeId: string,
    dto: {
      leaveType: LeaveType;
      startsOn: Date;
      endsOn: Date;
      days: number;
      reason?: string;
    },
  ) {
    return client.leaveRequest.create({ data: { employeeId, ...dto } });
  }

  listMine(employeeId: string) {
    return this.prisma.$transaction([
      this.prisma.attendanceCorrectionRequest.findMany({
        where: { employeeId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.overtimeRequest.findMany({
        where: { employeeId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.leaveRequest.findMany({
        where: { employeeId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);
  }

  listPending(cursor: PendingCursor | undefined, limit: number) {
    const correctionWhere: Prisma.AttendanceCorrectionRequestWhereInput = {
      status: RequestStatus.PENDING,
      ...(this.afterCursor(cursor, ApprovalTargetType.ATTENDANCE_CORRECTION) ?? {}),
    };
    const overtimeWhere: Prisma.OvertimeRequestWhereInput = {
      status: RequestStatus.PENDING,
      ...(this.afterCursor(cursor, ApprovalTargetType.OVERTIME) ?? {}),
    };
    const leaveWhere: Prisma.LeaveRequestWhereInput = {
      status: RequestStatus.PENDING,
      ...(this.afterCursor(cursor, ApprovalTargetType.LEAVE) ?? {}),
    };
    return this.prisma.$transaction([
      this.prisma.attendanceCorrectionRequest.findMany({
        where: correctionWhere,
        include: {
          employee: { select: { employeeNumber: true, familyName: true, givenName: true } },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit + 1,
      }),
      this.prisma.overtimeRequest.findMany({
        where: overtimeWhere,
        include: {
          employee: { select: { employeeNumber: true, familyName: true, givenName: true } },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit + 1,
      }),
      this.prisma.leaveRequest.findMany({
        where: leaveWhere,
        include: {
          employee: { select: { employeeNumber: true, familyName: true, givenName: true } },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit + 1,
      }),
    ]);
  }

  private afterCursor(
    cursor: PendingCursor | undefined,
    type: ApprovalTargetType,
  ): PendingCursorFilter | undefined {
    if (!cursor) {
      return undefined;
    }

    const sameTimestamp = new Date(cursor.createdAt);
    const exactTieBreak = type > cursor.type ? [{ createdAt: sameTimestamp, id: cursor.id }] : [];
    return {
      OR: [
        { createdAt: { gt: sameTimestamp } },
        { createdAt: sameTimestamp, id: { gt: cursor.id } },
        ...exactTieBreak,
      ],
    };
  }

  async decide(
    client: DatabaseClient,
    targetType: ApprovalTargetType,
    targetId: string,
    decision: 'APPROVED' | 'REJECTED',
    approverEmployeeId: string,
    comment?: string,
  ) {
    const request = await this.findPendingRequest(client, targetType, targetId);
    if (!request) {
      return null;
    }

    if (request.employeeId === approverEmployeeId) {
      return { selfApproval: true as const };
    }

    const updated = await this.updateRequestStatus(client, targetType, targetId, decision);
    const approval = await client.approval.create({
      data: {
        targetType,
        targetId,
        approverEmployeeId,
        status: decision,
        ...(comment ? { comment } : {}),
      },
    });
    return { selfApproval: false as const, request: updated, approval };
  }

  private findPendingRequest(
    client: DatabaseClient,
    targetType: ApprovalTargetType,
    targetId: string,
  ) {
    const where = { id: targetId, status: RequestStatus.PENDING };
    switch (targetType) {
      case ApprovalTargetType.ATTENDANCE_CORRECTION:
        return client.attendanceCorrectionRequest.findFirst({ where });
      case ApprovalTargetType.OVERTIME:
        return client.overtimeRequest.findFirst({ where });
      case ApprovalTargetType.LEAVE:
        return client.leaveRequest.findFirst({ where });
    }
  }

  private updateRequestStatus(
    client: DatabaseClient,
    targetType: ApprovalTargetType,
    targetId: string,
    status: 'APPROVED' | 'REJECTED',
  ) {
    switch (targetType) {
      case ApprovalTargetType.ATTENDANCE_CORRECTION:
        return client.attendanceCorrectionRequest.update({
          where: { id: targetId },
          data: { status },
        });
      case ApprovalTargetType.OVERTIME:
        return client.overtimeRequest.update({ where: { id: targetId }, data: { status } });
      case ApprovalTargetType.LEAVE:
        return client.leaveRequest.update({ where: { id: targetId }, data: { status } });
    }
  }
}
