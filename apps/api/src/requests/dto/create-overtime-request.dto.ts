import { Transform } from 'class-transformer';
import { IsInt, IsISO8601, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateOvertimeRequestDto {
  @IsISO8601({ strict: true })
  workDate!: string;

  @Transform(({ value }: { value: unknown }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(1_440)
  requestedMinutes!: number;

  @IsString()
  @MaxLength(1000)
  reason!: string;
}
