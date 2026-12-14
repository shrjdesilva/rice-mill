import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateRoleDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsUUID()
  company_id: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  permission_ids?: string[];
}

export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  permission_ids?: string[];

  @IsOptional()
  @IsString()
  status?: string;
}

export class AssignRoleToUserDto {
  @IsUUID()
  user_id: string;

  @IsUUID()
  role_id: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  valid_from?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  valid_until?: Date;
}

export class DelegateRoleDto {
  @IsUUID()
  user_id: string;

  @IsUUID()
  role_id: string;

  @Type(() => Date)
  @IsDate()
  valid_until: Date; // Delegation expiry

  @IsString()
  delegation_reason: string;

  @IsUUID()
  delegated_by: string; // Current user ID
}

export class CreateApprovalAuthorityDto {
  @IsUUID()
  role_id: string;

  @IsString()
  approval_type: string;

  @IsString()
  scope_type: string;

  @IsOptional()
  @IsUUID()
  scope_id?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  amount_limit?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  quantity_limit?: number;

  @IsOptional()
  @IsBoolean()
  can_delegate?: boolean;

  @IsOptional()
  @IsBoolean()
  requires_mfa?: boolean;
}

export class CheckApprovalAuthorityDto {
  @IsUUID()
  user_id: string;

  @IsString()
  approval_type: string;

  @IsOptional()
  @IsUUID()
  scope_id?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  amount?: number;
}
