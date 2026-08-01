import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { ReportQueryDto } from './dto/report-query.dto';
import { ReportService } from './report.service';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportController {
  constructor(private readonly service: ReportService) {}

  @Get('me/monthly')
  monthlyMine(@CurrentUser() user: AuthUser, @Query() query: ReportQueryDto) {
    return this.service.monthlyEmployee(user.employeeId, query.month);
  }

  @Get('attendance/status')
  @Roles(UserRole.MANAGER, UserRole.SYSTEM_ADMIN)
  statusSummary(@Query() query: ReportQueryDto) {
    return this.service.statusSummary(query.from, query.to);
  }

  @Get('department/monthly')
  @Roles(UserRole.MANAGER, UserRole.SYSTEM_ADMIN)
  monthlyDepartment(@Query() query: ReportQueryDto) {
    if (!query.departmentId) {
      throw new BadRequestException('departmentId is required.');
    }
    return this.service.monthlyDepartment(query.departmentId, query.month);
  }
}
