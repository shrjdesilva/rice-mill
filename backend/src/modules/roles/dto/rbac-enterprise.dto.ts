import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CopyRoleDto {
  @IsString()
  new_name: string;

  @IsOptional()
  @IsString()
  role_code?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  department_name?: string;
}

export class CreatePermissionOverrideDto {
  @IsUUID()
  user_id: string;

  @IsUUID()
  permission_id: string;

  @IsIn(['GRANT', 'DENY'])
  effect: string;

  @IsOptional()
  @IsIn(['COMPANY_WIDE', 'SELECTED_MILL', 'SELECTED_BRANCH', 'SELECTED_WAREHOUSE', 'OWN_RECORDS'])
  scope_type?: string;

  @IsOptional()
  @IsUUID()
  scope_id?: string;

  @IsString()
  reason: string;

  @IsOptional()
  @IsDateString()
  valid_from?: string;

  @IsOptional()
  @IsDateString()
  valid_until?: string;
}

export class CreateDataScopeDto {
  @IsUUID()
  user_id: string;

  @IsIn([
    'COMPANY_WIDE',
    'SELECTED_MILL',
    'SELECTED_BRANCH',
    'SELECTED_WAREHOUSE',
    'ASSIGNED_TERRITORY',
    'OWN_RECORDS',
  ])
  scope_type: string;

  @IsOptional()
  @IsUUID()
  scope_entity_id?: string;

  @IsOptional()
  @IsString()
  scope_label?: string;
}

export class CreatePermissionDelegationDto {
  @IsUUID()
  delegate_user_id: string;

  @IsUUID()
  permission_id: string;

  @IsOptional()
  @IsString()
  scope_type?: string;

  @IsOptional()
  @IsUUID()
  scope_id?: string;

  @IsOptional()
  @IsBoolean()
  allow_onward_delegation?: boolean;

  @IsDateString()
  start_at: string;

  @IsDateString()
  expires_at: string;

  @IsString()
  reason: string;
}

export class CreateConflictRuleDto {
  @IsString()
  conflict_code: string;

  @IsString()
  name: string;

  @IsString()
  permission_a: string;

  @IsString()
  permission_b: string;

  @IsOptional()
  @IsIn(['HIGH', 'CRITICAL'])
  severity?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class EmergencyRevokeDto {
  @IsUUID()
  user_id: string;

  @IsString()
  reason: string;
}

export class CreateRoleFromTemplateDto {
  @IsUUID()
  template_id: string;

  @IsOptional()
  @IsString()
  custom_name?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permission_keys?: string[];
}
