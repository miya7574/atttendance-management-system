import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { AssignDepartmentDto } from './dto/assign-department.dto';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { EmployeeQueryDto } from './dto/employee-query.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { OrganizationService } from './organization.service';
import { WriteThrottle } from '../common/throttle.decorator';

@ApiTags('organization')
@ApiBearerAuth()
@Controller()
export class OrganizationController {
  constructor(private readonly service: OrganizationService) {}

  @Get('employees')
  @Roles(UserRole.MANAGER, UserRole.SYSTEM_ADMIN)
  listEmployees(@Query() query: EmployeeQueryDto) {
    return this.service.listEmployees(query);
  }

  @Get('employees/:id')
  @Roles(UserRole.MANAGER, UserRole.SYSTEM_ADMIN)
  getEmployee(@Param('id') id: string) {
    return this.service.getEmployee(id);
  }

  @Post('employees')
  @Roles(UserRole.SYSTEM_ADMIN)
  @WriteThrottle
  createEmployee(@CurrentUser() user: AuthUser, @Body() dto: CreateEmployeeDto) {
    return this.service.createEmployee(dto, user.userProfileId);
  }

  @Patch('employees/:id')
  @Roles(UserRole.SYSTEM_ADMIN)
  @WriteThrottle
  updateEmployee(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
  ) {
    return this.service.updateEmployee(id, dto, user.userProfileId);
  }

  @Delete('employees/:id')
  @Roles(UserRole.SYSTEM_ADMIN)
  @WriteThrottle
  deleteEmployee(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteEmployee(id, user.userProfileId);
  }

  @Post('employees/:id/departments')
  @Roles(UserRole.SYSTEM_ADMIN)
  @WriteThrottle
  assignDepartment(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: AssignDepartmentDto,
  ) {
    return this.service.assignDepartment(id, dto, user.userProfileId);
  }

  @Get('departments')
  @Roles(UserRole.SYSTEM_ADMIN)
  listDepartments() {
    return this.service.listDepartments();
  }

  @Post('departments')
  @Roles(UserRole.SYSTEM_ADMIN)
  @WriteThrottle
  createDepartment(@CurrentUser() user: AuthUser, @Body() dto: CreateDepartmentDto) {
    return this.service.createDepartment(dto, user.userProfileId);
  }

  @Patch('departments/:id')
  @Roles(UserRole.SYSTEM_ADMIN)
  @WriteThrottle
  updateDepartment(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateDepartmentDto,
  ) {
    return this.service.updateDepartment(id, dto, user.userProfileId);
  }

  @Delete('departments/:id')
  @Roles(UserRole.SYSTEM_ADMIN)
  @WriteThrottle
  deleteDepartment(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.deleteDepartment(id, user.userProfileId);
  }
}
