import { Injectable } from '@nestjs/common';
import { AttendanceStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type DatabaseClient = PrismaService | Prisma.TransactionClient;

@Injectable()
export class AttendanceRepository {
  findDaily(client: DatabaseClient, employeeId: string, workDate: Date) {
    return client.attendance.findUnique({
      where: { employeeId_workDate: { employeeId, workDate } },
      include: { breaks: { orderBy: { startedAt: 'asc' } } },
    });
  }

  createCheckIn(client: DatabaseClient, employeeId: string, workDate: Date, checkedInAt: Date) {
    return client.attendance.create({
      data: { employeeId, workDate, checkedInAt, status: AttendanceStatus.WORKING },
      include: { breaks: true },
    });
  }

  startBreak(client: DatabaseClient, attendanceId: string, startedAt: Date) {
    return client.break.create({ data: { attendanceId, startedAt } });
  }

  findOpenBreak(client: DatabaseClient, attendanceId: string) {
    return client.break.findFirst({
      where: { attendanceId, endedAt: null },
      orderBy: { startedAt: 'desc' },
    });
  }

  endBreak(client: DatabaseClient, breakId: string, endedAt: Date) {
    return client.break.update({ where: { id: breakId }, data: { endedAt } });
  }

  updateStatus(
    client: DatabaseClient,
    attendanceId: string,
    status: AttendanceStatus,
    checkedOutAt?: Date,
  ) {
    return client.attendance.update({
      where: { id: attendanceId },
      data: { status, ...(checkedOutAt ? { checkedOutAt } : {}) },
      include: { breaks: { orderBy: { startedAt: 'asc' } } },
    });
  }

  listForEmployee(
    employeeId: string,
    range: { startsAt: Date; endsBefore: Date },
    pagination: { cursor?: string; limit: number },
  ) {
    const args = {
      where: {
        employeeId,
        workDate: { gte: range.startsAt, lt: range.endsBefore },
      },
      take: pagination.limit + 1,
      orderBy: [{ workDate: 'desc' }, { id: 'desc' }],
      include: { breaks: { orderBy: { startedAt: 'asc' } } },
    } satisfies Prisma.AttendanceFindManyArgs;

    if (pagination.cursor) {
      return this.prisma.attendance.findMany({
        ...args,
        cursor: { id: pagination.cursor },
        skip: 1,
      });
    }

    return this.prisma.attendance.findMany(args);
  }

  constructor(private readonly prisma: PrismaService) {}
}
