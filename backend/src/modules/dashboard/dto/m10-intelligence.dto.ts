import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class DispatchM10NotificationDto {
  @IsOptional()
  @IsUUID()
  recipient_user_id?: string;

  @IsOptional()
  @IsString()
  idempotency_key?: string;

  @IsIn([
    'MANAGEMENT',
    'PROCUREMENT',
    'FARMER_PAYMENTS',
    'PRODUCTION',
    'QUALITY',
    'INVENTORY',
    'PACKAGING',
    'SALES',
    'CREDIT',
    'FINANCE',
    'HR',
    'MAINTENANCE',
    'SECURITY',
    'SYSTEM_HEALTH',
  ])
  category: string;

  @IsOptional()
  @IsIn(['INFO', 'NORMAL', 'HIGH', 'CRITICAL'])
  priority?: string;

  @IsOptional()
  @IsIn(['IN_APP', 'EMAIL', 'SMS', 'WHATSAPP', 'PUSH'])
  channel?: string;

  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsOptional()
  @IsString()
  source_module?: string;

  @IsOptional()
  @IsString()
  action_link?: string;
}

export class SaveM10DashboardLayoutDto {
  @IsString()
  dashboard_key: string;

  @IsString()
  name: string;

  @IsArray()
  @IsString({ each: true })
  widgets_json: string[];

  @IsOptional()
  @IsUUID()
  default_mill_id?: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  refresh_seconds?: number;

  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}

export class UpdateM10NotificationPrefsDto {
  @IsOptional()
  @IsIn(['en', 'si', 'ta'])
  preferred_language?: string;

  @IsOptional()
  @IsBoolean()
  in_app_enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  email_enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  push_enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  daily_summary_enabled?: boolean;

  @IsOptional()
  @IsString()
  quiet_hours_start?: string;

  @IsOptional()
  @IsString()
  quiet_hours_end?: string;
}
