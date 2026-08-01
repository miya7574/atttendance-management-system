import { IsString, Matches, MaxLength } from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  @Matches(/^E[0-9]{4,10}$/)
  employeeNumber!: string;

  @IsString()
  @MaxLength(100)
  familyName!: string;

  @IsString()
  @MaxLength(100)
  givenName!: string;
}
