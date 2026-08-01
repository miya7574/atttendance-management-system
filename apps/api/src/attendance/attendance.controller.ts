import { Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user';
import { AttendanceService } from './attendance.service';
import { ListAttendanceQueryDto } from './dto/list-attendance-query.dto';
import { WriteThrottle } from '../common/throttle.decorator';

@ApiTags('attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('check-in')
  @WriteThrottle
  @ApiOperation({ summary: 'Check in for the current business date' })
  checkIn(@CurrentUser() user: AuthUser) {
    return this.attendanceService.checkIn(user.employeeId, user.userProfileId);
  }

  @Post('breaks/start')
  @WriteThrottle
  @ApiOperation({ summary: 'Start the active work-day break' })
  startBreak(@CurrentUser() user: AuthUser) {
    return this.attendanceService.startBreak(user.employeeId, user.userProfileId);
  }

  @Post('breaks/end')
  @WriteThrottle
  @ApiOperation({ summary: 'End the current break' })
  endBreak(@CurrentUser() user: AuthUser) {
    return this.attendanceService.endBreak(user.employeeId, user.userProfileId);
  }

  @Post('check-out')
  @WriteThrottle
  @ApiOperation({ summary: 'Check out for the current business date' })
  checkOut(@CurrentUser() user: AuthUser) {
    return this.attendanceService.checkOut(user.employeeId, user.userProfileId);
  }

  @Get('me/today')
  @ApiOkResponse({ description: 'Current employee attendance for today, or null before check-in' })
  getToday(@CurrentUser() user: AuthUser) {
    return this.attendanceService.getToday(user.employeeId);
  }

  @Get('me')
  @ApiOperation({ summary: 'List personal attendance for one month using cursor pagination' })
  listMine(@CurrentUser() user: AuthUser, @Query() query: ListAttendanceQueryDto) {
    return this.attendanceService.listForMonth(
      user.employeeId,
      query.month,
      query.cursor,
      query.limit,
    );
  }
}
