import { IsDateString, IsOptional, IsUUID } from 'class-validator';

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
