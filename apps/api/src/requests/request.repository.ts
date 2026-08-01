import { Injectable } from '@nestjs/common';
import { ApprovalTargetType, type LeaveType, type Prisma, RequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type DatabaseClient = PrismaService | Prisma.TransactionClient;

@Injectable()
export class RequestRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAttendanceForEmployee(employeeId: string, attendanceId: string) {
    return this.prisma.attendance.findFirst({ where: { id: attendanceId, employeeId } });
  }

  createCorrection(
    employeeId: string,
    dto: {
      attendanceId: string;
      requestedCheckIn?: Date;
      requestedCheckOut?: Date;
      reason: string;
    },
  ) {
    return this.prisma.attendanceCorrectionRequest.create({
      data: { employeeId, ...dto },
    });
  }

  createOvertime(
    employeeId: string,
    dto: { workDate: Date; requestedMinutes: number; reason: string },
  ) {
    return this.prisma.overtimeRequest.create({ data: { employeeId, ...dto } });
  }

  createLeave(
    employeeId: string,
    dto: {
      leaveType: LeaveType;
      startsOn: Date;
      endsOn: Date;
      days: number;
      reason?: string;
    },
  ) {
    return this.prisma.leaveRequest.create({ data: { employeeId, ...dto } });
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

  listPending() {
    return this.prisma.$transaction([
      this.prisma.attendanceCorrectionRequest.findMany({
        where: { status: RequestStatus.PENDING },
        include: {
          employee: { select: { employeeNumber: true, familyName: true, givenName: true } },
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),
      this.prisma.overtimeRequest.findMany({
        where: { status: RequestStatus.PENDING },
        include: {
          employee: { select: { employeeNumber: true, familyName: true, givenName: true } },
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),
      this.prisma.leaveRequest.findMany({
        where: { status: RequestStatus.PENDING },
        include: {
          employee: { select: { employeeNumber: true, familyName: true, givenName: true } },
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),
    ]);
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
