import { IsISO8601, IsOptional, IsString } from 'class-validator';

export class AssignDepartmentDto {
  @IsString()
  departmentId!: string;

  @IsISO8601({ strict: true })
  validFrom!: string;

  @IsOptional()
  @IsISO8601({ strict: true })
  validTo?: string;
}
