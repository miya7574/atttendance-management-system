import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type DatabaseClient = PrismaService | Prisma.TransactionClient;

@Injectable()
export class OrganizationRepository {
  constructor(private readonly prisma: PrismaService) {}

  listEmployees(search: string | undefined, offset: number, limit: number) {
    return this.prisma.employee.findMany({
      where: {
        deletedAt: null,
        ...(search
          ? {
              OR: [
                { employeeNumber: { contains: search, mode: 'insensitive' } },
                { familyName: { contains: search, mode: 'insensitive' } },
                { givenName: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      skip: offset,
      take: limit + 1,
      orderBy: [{ familyName: 'asc' }, { givenName: 'asc' }, { id: 'asc' }],
      include: {
        departmentMemberships: {
          where: { validTo: null },
          include: { department: true },
          orderBy: { validFrom: 'desc' },
        },
        userProfile: { select: { role: true, email: true } },
      },
    });
  }

  findEmployee(id: string, client: DatabaseClient = this.prisma) {
    return client.employee.findFirst({
      where: { id, deletedAt: null },
      include: {
        departmentMemberships: {
          include: { department: true },
          orderBy: { validFrom: 'desc' },
        },
        userProfile: { select: { role: true, email: true } },
      },
    });
  }

  createEmployee(
    data: { employeeNumber: string; familyName: string; givenName: string },
    client: DatabaseClient = this.prisma,
  ) {
    return client.employee.create({ data });
  }

  updateEmployee(
    id: string,
    data: Partial<{ employeeNumber: string; familyName: string; givenName: string }>,
    client: DatabaseClient = this.prisma,
  ) {
    return client.employee.update({ where: { id }, data });
  }

  softDeleteEmployee(id: string, client: DatabaseClient = this.prisma) {
    return client.employee.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  listDepartments() {
    return this.prisma.department.findMany({
      orderBy: { code: 'asc' },
      include: { parent: true, _count: { select: { children: true, memberships: true } } },
    });
  }

  findDepartment(id: string, client: DatabaseClient = this.prisma) {
    return client.department.findUnique({ where: { id } });
  }

  createDepartment(
    data: { code: string; name: string; parentId?: string | null },
    client: DatabaseClient = this.prisma,
  ) {
    return client.department.create({ data });
  }

  updateDepartment(
    id: string,
    data: Partial<{ code: string; name: string; parentId: string | null }>,
    client: DatabaseClient = this.prisma,
  ) {
    return client.department.update({ where: { id }, data });
  }

  countDepartmentUsage(id: string, client: DatabaseClient = this.prisma) {
    return client.employeeDepartment.count({ where: { departmentId: id, validTo: null } });
  }

  deleteDepartment(id: string, client: DatabaseClient = this.prisma) {
    return client.department.delete({ where: { id } });
  }

  assignDepartment(
    employeeId: string,
    data: { departmentId: string; validFrom: Date; validTo?: Date },
    client: DatabaseClient = this.prisma,
  ) {
    return client.employeeDepartment.create({ data: { employeeId, ...data } });
  }
}
