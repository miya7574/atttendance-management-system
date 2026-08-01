import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, AttendanceStatus, type Attendance, type Break } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttendanceRepository } from './attendance.repository';

type AttendanceWithBreaks = Attendance & { breaks: Break[] };

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attendanceRepository: AttendanceRepository,
    private readonly auditService: AuditService,
  ) {}

  checkIn(employeeId: string, actorId: string, now = new Date()): Promise<AttendanceWithBreaks> {
    const workDate = this.toBusinessDate(now);
    return this.prisma.$transaction(async (transaction) => {
      const existing = await this.attendanceRepository.findDaily(transaction, employeeId, workDate);
      if (existing) {
        throw new ConflictException('You have already checked in for this work date.');
      }

      const attendance = await this.attendanceRepository.createCheckIn(
        transaction,
        employeeId,
        workDate,
        now,
      );
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.CHECK_IN,
        targetType: 'ATTENDANCE',
        targetId: attendance.id,
        metadata: { toStatus: attendance.status },
      });
      return attendance;
    });
  }

  startBreak(employeeId: string, actorId: string, now = new Date()): Promise<AttendanceWithBreaks> {
    return this.prisma.$transaction(async (transaction) => {
      const attendance = await this.findWorkingAttendance(transaction, employeeId, now);
      const openBreak = await this.attendanceRepository.findOpenBreak(transaction, attendance.id);
      if (openBreak) {
        throw new ConflictException('A break is already in progress.');
      }

      await this.attendanceRepository.startBreak(transaction, attendance.id, now);
      const updated = await this.attendanceRepository.updateStatus(
        transaction,
        attendance.id,
        AttendanceStatus.ON_BREAK,
      );
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.START_BREAK,
        targetType: 'ATTENDANCE',
        targetId: attendance.id,
        metadata: { fromStatus: attendance.status, toStatus: updated.status },
      });
      return updated;
    });
  }

  endBreak(employeeId: string, actorId: string, now = new Date()): Promise<AttendanceWithBreaks> {
    return this.prisma.$transaction(async (transaction) => {
      const attendance = await this.findDailyOrThrow(transaction, employeeId, now);
      if (attendance.status !== AttendanceStatus.ON_BREAK) {
        throw new ConflictException('There is no active break to end.');
      }

      const openBreak = await this.attendanceRepository.findOpenBreak(transaction, attendance.id);
      if (!openBreak) {
        throw new ConflictException('The attendance status and break records are inconsistent.');
      }

      await this.attendanceRepository.endBreak(transaction, openBreak.id, now);
      const updated = await this.attendanceRepository.updateStatus(
        transaction,
        attendance.id,
        AttendanceStatus.WORKING,
      );
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.END_BREAK,
        targetType: 'ATTENDANCE',
        targetId: attendance.id,
        metadata: { fromStatus: attendance.status, toStatus: updated.status },
      });
      return updated;
    });
  }

  checkOut(employeeId: string, actorId: string, now = new Date()): Promise<AttendanceWithBreaks> {
    return this.prisma.$transaction(async (transaction) => {
      const attendance = await this.findDailyOrThrow(transaction, employeeId, now);
      if (attendance.status === AttendanceStatus.ON_BREAK) {
        throw new ConflictException('End the active break before checking out.');
      }
      if (attendance.status === AttendanceStatus.FINISHED || attendance.checkedOutAt) {
        throw new ConflictException('You have already checked out for this work date.');
      }

      const openBreak = await this.attendanceRepository.findOpenBreak(transaction, attendance.id);
      if (openBreak) {
        throw new ConflictException('An open break prevents check-out.');
      }

      const updated = await this.attendanceRepository.updateStatus(
        transaction,
        attendance.id,
        AttendanceStatus.FINISHED,
        now,
      );
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.CHECK_OUT,
        targetType: 'ATTENDANCE',
        targetId: attendance.id,
        metadata: { fromStatus: attendance.status, toStatus: updated.status },
      });
      return updated;
    });
  }

  async getToday(
    employeeId: string,
    now = new Date(),
  ): Promise<ReturnType<AttendanceService['toSummary']> | null> {
    const attendance = await this.attendanceRepository.findDaily(
      this.prisma,
      employeeId,
      this.toBusinessDate(now),
    );
    return attendance ? this.toSummary(attendance) : null;
  }

  async listForMonth(
    employeeId: string,
    month: string | undefined,
    cursor: string | undefined,
    limit: number,
  ): Promise<{ items: ReturnType<AttendanceService['toSummary']>[]; nextCursor: string | null }> {
    const range = this.monthRange(month);
    const rows = await this.attendanceRepository.listForEmployee(employeeId, range, {
      ...(cursor ? { cursor } : {}),
      limit,
    });
    const hasNextPage = rows.length > limit;
    const page = hasNextPage ? rows.slice(0, limit) : rows;

    return {
      items: page.map((attendance) => this.toSummary(attendance)),
      nextCursor: hasNextPage ? (page.at(-1)?.id ?? null) : null,
    };
  }

  private async findWorkingAttendance(
    transaction: Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
    employeeId: string,
    now: Date,
  ): Promise<AttendanceWithBreaks> {
    const attendance = await this.findDailyOrThrow(transaction, employeeId, now);
    if (attendance.status !== AttendanceStatus.WORKING || attendance.checkedOutAt) {
      throw new ConflictException('You must be working to start a break.');
    }
    return attendance;
  }

  private async findDailyOrThrow(
    transaction: Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
    employeeId: string,
    now: Date,
  ): Promise<AttendanceWithBreaks> {
    const attendance = await this.attendanceRepository.findDaily(
      transaction,
      employeeId,
      this.toBusinessDate(now),
    );
    if (!attendance) {
      throw new NotFoundException('No attendance exists for the current work date.');
    }
    return attendance;
  }

  private toSummary(attendance: AttendanceWithBreaks) {
    const breakMinutes = attendance.breaks.reduce((total, item) => {
      if (!item.endedAt) {
        return total;
      }
      return (
        total +
        Math.max(0, Math.floor((item.endedAt.getTime() - item.startedAt.getTime()) / 60_000))
      );
    }, 0);
    const workingMinutes = attendance.checkedOutAt
      ? Math.max(
          0,
          Math.floor(
            (attendance.checkedOutAt.getTime() - attendance.checkedInAt.getTime()) / 60_000,
          ) - breakMinutes,
        )
      : null;

    return {
      id: attendance.id,
      workDate: attendance.workDate.toISOString().slice(0, 10),
      status: attendance.status,
      checkedInAt: attendance.checkedInAt.toISOString(),
      checkedOutAt: attendance.checkedOutAt?.toISOString() ?? null,
      breakMinutes,
      workingMinutes,
    };
  }

  private toBusinessDate(instant: Date): Date {
    const timeZone = process.env.BUSINESS_TIME_ZONE ?? 'Asia/Tokyo';
    const values = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(instant)
      .reduce<Record<string, string>>((parts, part) => ({ ...parts, [part.type]: part.value }), {});
    return new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)));
  }

  private monthRange(month: string | undefined): { startsAt: Date; endsBefore: Date } {
    const selectedMonth = month ?? this.toBusinessDate(new Date()).toISOString().slice(0, 7);
    const year = Number(selectedMonth.slice(0, 4));
    const monthNumber = Number(selectedMonth.slice(5, 7));
    return {
      startsAt: new Date(Date.UTC(year, monthNumber - 1, 1)),
      endsBefore: new Date(Date.UTC(year, monthNumber, 1)),
    };
  }
}
