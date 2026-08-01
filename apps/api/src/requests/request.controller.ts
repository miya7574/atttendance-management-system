import { Body, Controller, Get, Param, ParseEnumPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApprovalTargetType, RequestStatus, UserRole } from '@prisma/client';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { ApprovalDecisionDto } from './dto/approval-decision.dto';
import { CreateCorrectionRequestDto } from './dto/create-correction-request.dto';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { CreateOvertimeRequestDto } from './dto/create-overtime-request.dto';
import { RequestService } from './request.service';

@ApiTags('requests')
@ApiBearerAuth()
@Controller('requests')
export class RequestController {
  constructor(private readonly requestService: RequestService) {}

  @Post('attendance-corrections')
  createCorrection(@CurrentUser() user: AuthUser, @Body() dto: CreateCorrectionRequestDto) {
    return this.requestService.createCorrection(user.employeeId, dto);
  }

  @Post('overtime')
  createOvertime(@CurrentUser() user: AuthUser, @Body() dto: CreateOvertimeRequestDto) {
    return this.requestService.createOvertime(user.employeeId, dto);
  }

  @Post('leave')
  createLeave(@CurrentUser() user: AuthUser, @Body() dto: CreateLeaveRequestDto) {
    return this.requestService.createLeave(user.employeeId, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'List the current employee request history' })
  listMine(@CurrentUser() user: AuthUser) {
    return this.requestService.listMine(user.employeeId);
  }

  @Get('pending')
  @Roles(UserRole.MANAGER, UserRole.SYSTEM_ADMIN)
  listPending() {
    return this.requestService.listPending();
  }

  @Post(':targetType/:targetId/decision')
  @Roles(UserRole.MANAGER, UserRole.SYSTEM_ADMIN)
  decide(
    @CurrentUser() user: AuthUser,
    @Param('targetType', new ParseEnumPipe(ApprovalTargetType)) targetType: ApprovalTargetType,
    @Param('targetId') targetId: string,
    @Body() dto: ApprovalDecisionDto,
  ) {
    return this.requestService.decide(
      user.employeeId,
      targetType,
      targetId,
      dto.decision === 'APPROVED' ? RequestStatus.APPROVED : RequestStatus.REJECTED,
      dto.comment,
    );
  }
}
