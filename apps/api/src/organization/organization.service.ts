import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { OrganizationRepository } from './organization.repository';
import type { AssignDepartmentDto } from './dto/assign-department.dto';
import type { CreateDepartmentDto } from './dto/create-department.dto';
import type { CreateEmployeeDto } from './dto/create-employee.dto';
import type { EmployeeQueryDto } from './dto/employee-query.dto';
import type { UpdateDepartmentDto } from './dto/update-department.dto';
import type { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class OrganizationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: OrganizationRepository,
    private readonly auditService: AuditService,
  ) {}

  async listEmployees(query: EmployeeQueryDto) {
    const rows = await this.repository.listEmployees(query.search, query.offset, query.limit);
    const hasNextPage = rows.length > query.limit;
    return {
      items: hasNextPage ? rows.slice(0, query.limit) : rows,
      nextOffset: hasNextPage ? query.offset + query.limit : null,
    };
  }

  async getEmployee(id: string) {
    const employee = await this.repository.findEmployee(id);
    if (!employee) {
      throw new NotFoundException('Employee not found.');
    }
    return employee;
  }

  async createEmployee(dto: CreateEmployeeDto, actorId: string) {
    return this.prisma.$transaction(async (transaction) => {
      try {
        const employee = await this.repository.createEmployee(dto, transaction);
        await this.auditService.record(transaction, {
          actorId,
          action: AuditAction.CREATE,
          targetType: 'EMPLOYEE',
          targetId: employee.id,
          metadata: { changedFields: ['employeeNumber', 'familyName', 'givenName'] },
        });
        return employee;
      } catch (error) {
        this.rethrowUniqueConflict(error, 'Employee number is already in use.');
      }
    });
  }

  async updateEmployee(id: string, dto: UpdateEmployeeDto, actorId: string) {
    return this.prisma.$transaction(async (transaction) => {
      if (!(await this.repository.findEmployee(id, transaction))) {
        throw new NotFoundException('Employee not found.');
      }
      try {
        const employee = await this.repository.updateEmployee(id, dto, transaction);
        await this.auditService.record(transaction, {
          actorId,
          action: AuditAction.UPDATE,
          targetType: 'EMPLOYEE',
          targetId: id,
          metadata: { changedFields: Object.keys(dto) },
        });
        return employee;
      } catch (error) {
        this.rethrowUniqueConflict(error, 'Employee number is already in use.');
      }
    });
  }

  async deleteEmployee(id: string, actorId: string) {
    return this.prisma.$transaction(async (transaction) => {
      if (!(await this.repository.findEmployee(id, transaction))) {
        throw new NotFoundException('Employee not found.');
      }
      const employee = await this.repository.softDeleteEmployee(id, transaction);
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.DELETE,
        targetType: 'EMPLOYEE',
        targetId: id,
      });
      return employee;
    });
  }

  listDepartments() {
    return this.repository.listDepartments();
  }

  async createDepartment(dto: CreateDepartmentDto, actorId: string) {
    return this.prisma.$transaction(async (transaction) => {
      await this.validateParent(transaction, undefined, dto.parentId);
      try {
        const department = await this.repository.createDepartment(dto, transaction);
        await this.auditService.record(transaction, {
          actorId,
          action: AuditAction.CREATE,
          targetType: 'DEPARTMENT',
          targetId: department.id,
          metadata: { changedFields: ['code', 'name', ...(dto.parentId ? ['parentId'] : [])] },
        });
        return department;
      } catch (error) {
        this.rethrowUniqueConflict(error, 'Department code is already in use.');
      }
    });
  }

  async updateDepartment(id: string, dto: UpdateDepartmentDto, actorId: string) {
    return this.prisma.$transaction(async (transaction) => {
      if (!(await this.repository.findDepartment(id, transaction))) {
        throw new NotFoundException('Department not found.');
      }
      await this.validateParent(transaction, id, dto.parentId);
      try {
        const department = await this.repository.updateDepartment(id, dto, transaction);
        await this.auditService.record(transaction, {
          actorId,
          action: AuditAction.UPDATE,
          targetType: 'DEPARTMENT',
          targetId: id,
          metadata: { changedFields: Object.keys(dto) },
        });
        return department;
      } catch (error) {
        this.rethrowUniqueConflict(error, 'Department code is already in use.');
      }
    });
  }

  async deleteDepartment(id: string, actorId: string) {
    return this.prisma.$transaction(async (transaction) => {
      if (!(await this.repository.findDepartment(id, transaction))) {
        throw new NotFoundException('Department not found.');
      }
      if ((await this.repository.countDepartmentUsage(id, transaction)) > 0) {
        throw new ConflictException('A department with active memberships cannot be deleted.');
      }
      const department = await this.repository.deleteDepartment(id, transaction);
      await this.auditService.record(transaction, {
        actorId,
        action: AuditAction.DELETE,
        targetType: 'DEPARTMENT',
        targetId: id,
      });
      return department;
    });
  }

  async assignDepartment(employeeId: string, dto: AssignDepartmentDto, actorId: string) {
    return this.prisma.$transaction(async (transaction) => {
      if (!(await this.repository.findEmployee(employeeId, transaction))) {
        throw new NotFoundException('Employee not found.');
      }
      if (!(await this.repository.findDepartment(dto.departmentId, transaction))) {
        throw new NotFoundException('Department not found.');
      }
      if (dto.validTo && new Date(dto.validTo) < new Date(dto.validFrom)) {
        throw new ConflictException('Membership end date must not precede its start date.');
      }
      try {
        const membership = await this.repository.assignDepartment(
          employeeId,
          {
            departmentId: dto.departmentId,
            validFrom: this.toDate(dto.validFrom),
            ...(dto.validTo ? { validTo: this.toDate(dto.validTo) } : {}),
          },
          transaction,
        );
        await this.auditService.record(transaction, {
          actorId,
          action: AuditAction.CREATE,
          targetType: 'EMPLOYEE_DEPARTMENT',
          targetId: membership.id,
          metadata: { employeeId, departmentId: dto.departmentId },
        });
        return membership;
      } catch (error) {
        this.rethrowUniqueConflict(error, 'This department membership already exists.');
      }
    });
  }

  private async validateParent(
    transaction: Prisma.TransactionClient,
    departmentId: string | undefined,
    parentId: string | null | undefined,
  ): Promise<void> {
    if (!parentId) {
      return;
    }

    const visited = new Set<string>();
    let currentId: string | null = parentId;
    while (currentId) {
      if (currentId === departmentId || visited.has(currentId)) {
        throw new ConflictException('Department hierarchy cannot contain a cycle.');
      }
      visited.add(currentId);
      const parent = await this.repository.findDepartment(currentId, transaction);
      if (!parent) {
        throw new NotFoundException('Parent department not found.');
      }
      currentId = parent.parentId;
    }
  }

  private toDate(value: string): Date {
    return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  }

  private rethrowUniqueConflict(error: unknown, message: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(message);
    }
    throw error;
  }
}
