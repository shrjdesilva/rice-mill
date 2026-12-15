import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class RecordM08SecurityEventDto {
  @IsIn([
    'AUTHENTICATION',
    'USER_PERMISSION',
    'APPROVAL',
    'FINANCIAL',
    'PROCUREMENT_INVENTORY',
    'PRODUCTION',
    'SALES_CREDIT',
    'DEVICE_INTEGRATION',
    'CONFIG',
  ])
  category: string;

  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity?: string;

  @IsOptional()
  @IsIn(['SUCCESS', 'REJECTED', 'BLOCKED', 'FAILED'])
  outcome?: string;

  @IsOptional()
  @IsIn(['WEB', 'MOBILE', 'WINDOWS_CONNECTOR', 'API', 'INTEGRATION'])
  source_channel?: string;

  @IsOptional()
  @IsString()
  module_code?: string;

  @IsString()
  entity_type: string;

  @IsString()
  entity_id: string;

  @IsOptional()
  @IsObject()
  previous_values_json?: Record<string, any>;

  @IsOptional()
  @IsObject()
  new_values_json?: Record<string, any>;

  @IsOptional()
  @IsString()
  approval_ref?: string;

  @IsOptional()
  @IsString()
  source_ip?: string;

  @IsOptional()
  @IsBoolean()
  is_suspicious?: boolean;

  @IsString()
  summary: string;
}

export class CreateM08IncidentDto {
  @IsString()
  title: string;

  @IsString()
  category: string;

  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity?: string;

  @IsOptional()
  @IsUUID()
  assigned_to_user_id?: string;

  @IsOptional()
  @IsUUID()
  related_event_id?: string;

  @IsString()
  summary: string;
}

export class UpdateM08IncidentStatusDto {
  @IsIn(['INVESTIGATING', 'CONTAINED', 'RESOLVED', 'CLOSED'])
  status: string;

  @IsOptional()
  @IsString()
  investigation_notes?: string;

  @IsOptional()
  @IsString()
  resolution_notes?: string;
}

export class RecordM08DeviceEventDto {
  @IsIn(['WEIGHBRIDGE_XK315A', 'WINDOWS_GATEWAY', 'MOBILE_POS', 'API_CLIENT'])
  device_type: string;

  @IsString()
  device_identifier: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsIn([
    'HEARTBEAT',
    'DISCONNECT',
    'TAMPER_ALERT',
    'RAW_READING_MISMATCH',
    'AUTH_FAILURE',
    'SYNC_CONFLICT',
  ])
  event_type: string;

  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity?: string;

  @IsString()
  payload_summary: string;
}

export class ExportM08EvidenceDto {
  @IsIn([
    'AUDIT_EVIDENCE',
    'FINANCIAL_REPORT',
    'INVENTORY_REPORT',
    'SECURITY_INCIDENTS',
    'ACCESS_REVIEW',
  ])
  export_type: string;

  @IsOptional()
  @IsIn(['JSON', 'CSV', 'PDF'])
  format?: string;

  @IsOptional()
  @IsString()
  category_filter?: string;

  @IsString()
  reason: string;
}

export class UpsertM08RetentionPolicyDto {
  @IsString()
  policy_code: string;

  @IsString()
  log_category: string;

  @IsInt()
  @Min(90)
  retention_days: number;

  @IsOptional()
  @IsBoolean()
  archive_enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  immutable_lock?: boolean;
}
