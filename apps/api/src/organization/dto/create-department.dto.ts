import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateDepartmentDto {
  @IsString()
  @Matches(/^[A-Z][A-Z0-9_-]{1,15}$/)
  code!: string;

  @IsString()
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  parentId?: string | null;
}
