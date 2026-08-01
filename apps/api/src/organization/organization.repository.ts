import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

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

  findEmployee(id: string) {
    return this.prisma.employee.findFirst({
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

  createEmployee(data: { employeeNumber: string; familyName: string; givenName: string }) {
    return this.prisma.employee.create({ data });
  }

  updateEmployee(
    id: string,
    data: Partial<{ employeeNumber: string; familyName: string; givenName: string }>,
  ) {
    return this.prisma.employee.update({ where: { id }, data });
  }

  softDeleteEmployee(id: string) {
    return this.prisma.employee.update({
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

  findDepartment(id: string) {
    return this.prisma.department.findUnique({ where: { id } });
  }

  createDepartment(data: { code: string; name: string; parentId?: string }) {
    return this.prisma.department.create({ data });
  }

  updateDepartment(
    id: string,
    data: Partial<{ code: string; name: string; parentId: string | null }>,
  ) {
    return this.prisma.department.update({ where: { id }, data });
  }

  countDepartmentUsage(id: string) {
    return this.prisma.employeeDepartment.count({ where: { departmentId: id, validTo: null } });
  }

  deleteDepartment(id: string) {
    return this.prisma.department.delete({ where: { id } });
  }

  assignDepartment(
    employeeId: string,
    data: { departmentId: string; validFrom: Date; validTo?: Date },
  ) {
    return this.prisma.employeeDepartment.create({ data: { employeeId, ...data } });
  }
}
