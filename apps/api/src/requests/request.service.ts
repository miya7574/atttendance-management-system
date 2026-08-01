import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalTargetType, AuditAction } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateCorrectionRequestDto } from './dto/create-correction-request.dto';
import type { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import type { CreateOvertimeRequestDto } from './dto/create-overtime-request.dto';
import { RequestRepository } from './request.repository';
import { decodePendingCursor, encodePendingCursor, type PendingCursor } from './pending-pagination';

@Injectable()
export class RequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestRepository: RequestRepository,
    private readonly auditService: AuditService,
  ) {}

  async createCorrection(employeeId: string, actorId: string, dto: CreateCorrectionRequestDto) {
    return this.prisma.$transaction(async (transaction) => {
      const attendance = await this.requestRepository.findAttendanceForEmployee(
        employeeId,
        dto.attendanceId,
        transaction,
      );
      if (!attendance) {
        throw new NotFoundException('The selected attendance record was not found.');
      }

      const request = await this.requestRepository.createCorrection(transaction, employeeId, {
        attendanceId: dto.attendanceId,
        ...(dto.requestedCheckIn ? { requestedCheckIn: new Date(dto.requestedCheckIn) } : {}),
        ...(dto.requestedCheckOut ? { requestedCheckOut: new Date(dto.requestedCheckOut) } : {}),
        reason: dto.reason,
      });
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.CREATE,
        targetType: ApprovalTargetType.ATTENDANCE_CORRECTION,
        targetId: request.id,
        metadata: { requestType: ApprovalTargetType.ATTENDANCE_CORRECTION },
      });
      return request;
    });
  }

  createOvertime(employeeId: string, actorId: string, dto: CreateOvertimeRequestDto) {
    return this.prisma.$transaction(async (transaction) => {
      const request = await this.requestRepository.createOvertime(transaction, employeeId, {
        workDate: this.toDate(dto.workDate),
        requestedMinutes: dto.requestedMinutes,
        reason: dto.reason,
      });
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.CREATE,
        targetType: ApprovalTargetType.OVERTIME,
        targetId: request.id,
        metadata: { requestType: ApprovalTargetType.OVERTIME },
      });
      return request;
    });
  }

  createLeave(employeeId: string, actorId: string, dto: CreateLeaveRequestDto) {
    const startsOn = this.toDate(dto.startsOn);
    const endsOn = this.toDate(dto.endsOn);
    if (endsOn < startsOn) {
      throw new BadRequestException('Leave end date must not be before the start date.');
    }

    const days = Math.floor((endsOn.getTime() - startsOn.getTime()) / 86_400_000) + 1;
    return this.prisma.$transaction(async (transaction) => {
      const request = await this.requestRepository.createLeave(transaction, employeeId, {
        leaveType: dto.leaveType,
        startsOn,
        endsOn,
        days,
        ...(dto.reason ? { reason: dto.reason } : {}),
      });
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.CREATE,
        targetType: ApprovalTargetType.LEAVE,
        targetId: request.id,
        metadata: { requestType: ApprovalTargetType.LEAVE },
      });
      return request;
    });
  }

  listMine(employeeId: string) {
    return this.requestRepository.listMine(employeeId);
  }

  async listPending(cursorValue: string | undefined, limit: number) {
    const cursor: PendingCursor | undefined = cursorValue
      ? decodePendingCursor(cursorValue)
      : undefined;
    const [corrections, overtime, leave] = await this.requestRepository.listPending(cursor, limit);
    const items = [
      ...corrections.map((request) => ({ type: 'ATTENDANCE_CORRECTION' as const, request })),
      ...overtime.map((request) => ({ type: 'OVERTIME' as const, request })),
      ...leave.map((request) => ({ type: 'LEAVE' as const, request })),
    ];
    items.sort((left, right) => {
      const byDate = left.request.createdAt.getTime() - right.request.createdAt.getTime();
      if (byDate !== 0) return byDate;
      const byId = left.request.id.localeCompare(right.request.id);
      if (byId !== 0) return byId;
      return left.type.localeCompare(right.type);
    });

    const hasNextPage = items.length > limit;
    const page = hasNextPage ? items.slice(0, limit) : items;
    const last = page.at(-1);
    return {
      items: page,
      nextCursor:
        hasNextPage && last
          ? encodePendingCursor({
              createdAt: last.request.createdAt.toISOString(),
              id: last.request.id,
              type: last.type,
            })
          : null,
    };
  }

  async decide(
    approverEmployeeId: string,
    actorId: string,
    targetType: ApprovalTargetType,
    targetId: string,
    decision: 'APPROVED' | 'REJECTED',
    comment?: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const result = await this.requestRepository.decide(
        transaction,
        targetType,
        targetId,
        decision,
        approverEmployeeId,
        comment,
      );
      if (!result) {
        throw new NotFoundException('The pending request was not found.');
      }
      if (result.selfApproval) {
        throw new ConflictException('A requester cannot approve their own request.');
      }
      await this.auditService.record(transaction, {
        actorId,
        action: decision === 'APPROVED' ? AuditAction.APPROVE : AuditAction.REJECT,
        targetType,
        targetId,
        metadata: { decision },
      });
      return result;
    });
  }

  private toDate(value: string): Date {
    return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  }
}
