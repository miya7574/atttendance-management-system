import { Injectable } from '@nestjs/common';
import { ReportRepository } from './report.repository';

@Injectable()
export class ReportService {
  constructor(private readonly repository: ReportRepository) {}

  async monthlyEmployee(employeeId: string, month: string | undefined) {
    const range = this.monthRange(month);
    const rows = await this.repository.listAttendances(
      employeeId,
      range.startsAt,
      range.endsBefore,
    );
    return this.summarize(range.month, rows);
  }

  async monthlyDepartment(departmentId: string, month: string | undefined) {
    const range = this.monthRange(month);
    const rows = await this.repository.listAttendancesForDepartment(
      departmentId,
      range.startsAt,
      range.endsBefore,
    );
    return this.summarize(range.month, rows);
  }

  private summarize(
    month: string,
    rows: Array<{
      checkedInAt: Date;
      checkedOutAt: Date | null;
      breaks: Array<{ startedAt: Date; endedAt: Date | null }>;
    }>,
  ) {
    let breakMinutes = 0;
    let workingMinutes = 0;
    let overtimeMinutes = 0;

    for (const row of rows) {
      let rowBreakMinutes = 0;
      for (const item of row.breaks) {
        if (item.endedAt) rowBreakMinutes += this.minutes(item.startedAt, item.endedAt);
      }
      breakMinutes += rowBreakMinutes;
      if (row.checkedOutAt) {
        const minutes = Math.max(
          0,
          this.minutes(row.checkedInAt, row.checkedOutAt) - rowBreakMinutes,
        );
        workingMinutes += minutes;
        overtimeMinutes += Math.max(0, minutes - 480);
      }
    }

    return {
      month,
      attendanceDays: rows.length,
      completedDays: rows.filter((row) => row.checkedOutAt !== null).length,
      breakMinutes,
      workingMinutes,
      overtimeMinutes,
    };
  }

  async statusSummary(from: string | undefined, to: string | undefined) {
    const range = this.dateRange(from, to);
    const [statusGroups, total] = await Promise.all([
      this.repository.countByStatus(range.startsAt, range.endsBefore),
      this.repository.aggregateAttendance(range.startsAt, range.endsBefore),
    ]);
    return {
      from: range.startsAt.toISOString().slice(0, 10),
      to: range.endsBefore.toISOString().slice(0, 10),
      total: total._count.id,
      byStatus: statusGroups.map((group) => ({ status: group.status, count: group._count.id })),
    };
  }

  private monthRange(month: string | undefined) {
    const selected = month ?? new Date().toISOString().slice(0, 7);
    const year = Number(selected.slice(0, 4));
    const monthNumber = Number(selected.slice(5, 7));
    return {
      month: selected,
      startsAt: new Date(Date.UTC(year, monthNumber - 1, 1)),
      endsBefore: new Date(Date.UTC(year, monthNumber, 1)),
    };
  }

  private dateRange(from: string | undefined, to: string | undefined) {
    const startsAt = new Date(`${(from ?? new Date().toISOString()).slice(0, 10)}T00:00:00.000Z`);
    const endsBefore = new Date(`${(to ?? new Date().toISOString()).slice(0, 10)}T00:00:00.000Z`);
    endsBefore.setUTCDate(endsBefore.getUTCDate() + 1);
    return { startsAt, endsBefore };
  }

  private minutes(start: Date, end: Date): number {
    return Math.floor((end.getTime() - start.getTime()) / 60_000);
  }
}
