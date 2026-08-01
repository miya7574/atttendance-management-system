import { IsEnum, IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';
import { LeaveType } from '@prisma/client';

export class CreateLeaveRequestDto {
  @IsEnum(LeaveType)
  leaveType!: LeaveType;

  @IsISO8601({ strict: true })
  startsOn!: string;

  @IsISO8601({ strict: true })
  endsOn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}
