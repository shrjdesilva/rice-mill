import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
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

export class ResetUserPasswordDto {
  @IsString()
  @MinLength(8)
  new_password: string;
}

export class CreateAccessReviewDto {
  @IsUUID()
  target_user_id: string;

  @IsString()
  review_period: string;

  @IsIn(['CERTIFIED', 'REVOKE_REQUIRED', 'MODIFIED'])
  decision: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
