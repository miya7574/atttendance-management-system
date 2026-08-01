import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  listAttendances(employeeId: string, startsAt: Date, endsBefore: Date) {
    return this.prisma.attendance.findMany({
      where: { employeeId, workDate: { gte: startsAt, lt: endsBefore } },
      orderBy: { workDate: 'asc' },
      include: { breaks: true },
    });
  }

  async listAttendancesForDepartment(departmentId: string, startsAt: Date, endsBefore: Date) {
    const memberships = await this.prisma.employeeDepartment.findMany({
      where: {
        departmentId,
        validFrom: { lt: endsBefore },
        OR: [{ validTo: null }, { validTo: { gte: startsAt } }],
      },
      select: { employeeId: true, validFrom: true, validTo: true },
    });
    const rows = await this.prisma.attendance.findMany({
      where: {
        employeeId: { in: [...new Set(memberships.map((membership) => membership.employeeId))] },
        workDate: { gte: startsAt, lt: endsBefore },
      },
      orderBy: [{ workDate: 'asc' }, { employeeId: 'asc' }],
      include: { breaks: true },
    });
    return rows.filter((row) =>
      memberships.some(
        (membership) =>
          membership.employeeId === row.employeeId &&
          row.workDate >= membership.validFrom &&
          (membership.validTo === null || row.workDate <= membership.validTo),
      ),
    );
  }

  countByStatus(startsAt: Date, endsBefore: Date) {
    return this.prisma.attendance.groupBy({
      by: ['status'],
      where: { workDate: { gte: startsAt, lt: endsBefore } },
      _count: { id: true },
      orderBy: { status: 'asc' },
    });
  }

  aggregateAttendance(startsAt: Date, endsBefore: Date) {
    return this.prisma.attendance.aggregate({
      where: { workDate: { gte: startsAt, lt: endsBefore } },
      _count: { id: true },
    });
  }
}
