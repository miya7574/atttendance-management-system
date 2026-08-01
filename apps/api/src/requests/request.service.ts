import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalTargetType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateCorrectionRequestDto } from './dto/create-correction-request.dto';
import type { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import type { CreateOvertimeRequestDto } from './dto/create-overtime-request.dto';
import { RequestRepository } from './request.repository';

@Injectable()
export class RequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly requestRepository: RequestRepository,
  ) {}

  async createCorrection(employeeId: string, dto: CreateCorrectionRequestDto) {
    const attendance = await this.requestRepository.findAttendanceForEmployee(
      employeeId,
      dto.attendanceId,
    );
    if (!attendance) {
      throw new NotFoundException('The selected attendance record was not found.');
    }

    return this.requestRepository.createCorrection(employeeId, {
      attendanceId: dto.attendanceId,
      ...(dto.requestedCheckIn ? { requestedCheckIn: new Date(dto.requestedCheckIn) } : {}),
      ...(dto.requestedCheckOut ? { requestedCheckOut: new Date(dto.requestedCheckOut) } : {}),
      reason: dto.reason,
    });
  }

  createOvertime(employeeId: string, dto: CreateOvertimeRequestDto) {
    return this.requestRepository.createOvertime(employeeId, {
      workDate: this.toDate(dto.workDate),
      requestedMinutes: dto.requestedMinutes,
      reason: dto.reason,
    });
  }

  createLeave(employeeId: string, dto: CreateLeaveRequestDto) {
    const startsOn = this.toDate(dto.startsOn);
    const endsOn = this.toDate(dto.endsOn);
    if (endsOn < startsOn) {
      throw new BadRequestException('Leave end date must not be before the start date.');
    }

    const days = Math.floor((endsOn.getTime() - startsOn.getTime()) / 86_400_000) + 1;
    return this.requestRepository.createLeave(employeeId, {
      leaveType: dto.leaveType,
      startsOn,
      endsOn,
      days,
      ...(dto.reason ? { reason: dto.reason } : {}),
    });
  }

  listMine(employeeId: string) {
    return this.requestRepository.listMine(employeeId);
  }

  async listPending() {
    const [corrections, overtime, leave] = await this.requestRepository.listPending();
    return [
      ...corrections.map((request) => ({ type: 'ATTENDANCE_CORRECTION' as const, request })),
      ...overtime.map((request) => ({ type: 'OVERTIME' as const, request })),
      ...leave.map((request) => ({ type: 'LEAVE' as const, request })),
    ].sort((left, right) => left.request.createdAt.getTime() - right.request.createdAt.getTime());
  }

  async decide(
    approverEmployeeId: string,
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
      return result;
    });
  }

  private toDate(value: string): Date {
    return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  }
}
