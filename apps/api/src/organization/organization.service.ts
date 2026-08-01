import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OrganizationRepository } from './organization.repository';
import type { AssignDepartmentDto } from './dto/assign-department.dto';
import type { CreateDepartmentDto } from './dto/create-department.dto';
import type { CreateEmployeeDto } from './dto/create-employee.dto';
import type { EmployeeQueryDto } from './dto/employee-query.dto';
import type { UpdateDepartmentDto } from './dto/update-department.dto';
import type { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class OrganizationService {
  constructor(private readonly repository: OrganizationRepository) {}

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

  async createEmployee(dto: CreateEmployeeDto) {
    try {
      return await this.repository.createEmployee(dto);
    } catch (error) {
      this.rethrowUniqueConflict(error, 'Employee number is already in use.');
    }
  }

  async updateEmployee(id: string, dto: UpdateEmployeeDto) {
    await this.getEmployee(id);
    try {
      return await this.repository.updateEmployee(id, dto);
    } catch (error) {
      this.rethrowUniqueConflict(error, 'Employee number is already in use.');
    }
  }

  async deleteEmployee(id: string) {
    await this.getEmployee(id);
    return this.repository.softDeleteEmployee(id);
  }

  listDepartments() {
    return this.repository.listDepartments();
  }

  async createDepartment(dto: CreateDepartmentDto) {
    try {
      return await this.repository.createDepartment(dto);
    } catch (error) {
      this.rethrowUniqueConflict(error, 'Department code is already in use.');
    }
  }

  async updateDepartment(id: string, dto: UpdateDepartmentDto) {
    if (!(await this.repository.findDepartment(id))) {
      throw new NotFoundException('Department not found.');
    }
    try {
      return await this.repository.updateDepartment(id, dto);
    } catch (error) {
      this.rethrowUniqueConflict(error, 'Department code is already in use.');
    }
  }

  async deleteDepartment(id: string) {
    if (!(await this.repository.findDepartment(id))) {
      throw new NotFoundException('Department not found.');
    }
    if ((await this.repository.countDepartmentUsage(id)) > 0) {
      throw new ConflictException('A department with active memberships cannot be deleted.');
    }
    return this.repository.deleteDepartment(id);
  }

  async assignDepartment(employeeId: string, dto: AssignDepartmentDto) {
    await this.getEmployee(employeeId);
    if (!(await this.repository.findDepartment(dto.departmentId))) {
      throw new NotFoundException('Department not found.');
    }
    if (dto.validTo && new Date(dto.validTo) < new Date(dto.validFrom)) {
      throw new ConflictException('Membership end date must not precede its start date.');
    }
    try {
      return await this.repository.assignDepartment(employeeId, {
        departmentId: dto.departmentId,
        validFrom: this.toDate(dto.validFrom),
        ...(dto.validTo ? { validTo: this.toDate(dto.validTo) } : {}),
      });
    } catch (error) {
      this.rethrowUniqueConflict(error, 'This department membership already exists.');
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
