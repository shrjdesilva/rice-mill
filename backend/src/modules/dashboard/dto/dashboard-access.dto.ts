import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';

export class GrantMillAccessDto {
  @IsUUID()
  user_id: string;

  @IsUUID()
  mill_id: string;
}

export class AssignUserRoleDto {
  @IsUUID()
  user_id: string;

  @IsUUID()
  role_id: string;

  @IsOptional()
  @IsDateString()
  valid_from?: string;

  @IsOptional()
  @IsDateString()
  valid_until?: string;
}

export class CreateAdminUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsOptional()
  @IsUUID()
  company_id?: string;
}

export class UpdateUserStatusDto {
  @IsBoolean()
  is_active: boolean;
}
