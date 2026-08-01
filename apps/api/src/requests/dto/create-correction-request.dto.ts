import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCorrectionRequestDto {
  @IsString()
  attendanceId!: string;

  @IsOptional()
  @IsISO8601()
  requestedCheckIn?: string;

  @IsOptional()
  @IsISO8601()
  requestedCheckOut?: string;

  @IsString()
  @MaxLength(1000)
  reason!: string;
}
