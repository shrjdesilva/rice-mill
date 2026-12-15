import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateM09ChangeRequestDto {
  @IsString()
  config_key: string;

  @IsIn(['COMPANY', 'MILL', 'BRANCH', 'WAREHOUSE'])
  scope_type: string;

  @IsOptional()
  @IsString()
  scope_id?: string;

  new_value: any;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional()
  @IsDateString()
  effective_until?: string;

  @IsString()
  reason: string;
}

export class ResolveM09EffectiveDto {
  @IsString()
  config_key: string;

  @IsOptional()
  @IsString()
  mill_id?: string;

  @IsOptional()
  @IsString()
  branch_id?: string;

  @IsOptional()
  @IsString()
  warehouse_id?: string;
}

export class UpsertM09NumberingRuleDto {
  @IsString()
  document_type: string;

  @IsString()
  prefix: string;

  @IsOptional()
  @IsString()
  suffix?: string;

  @IsOptional()
  @IsBoolean()
  include_mill_code?: boolean;

  @IsOptional()
  @IsBoolean()
  include_year?: boolean;

  @IsOptional()
  @IsInt()
  @Min(3)
  min_digits?: number;
}

export class ConvertM09UomDto {
  @IsString()
  from_uom: string;

  @IsString()
  to_uom: string;

  @IsNumber()
  @Min(0)
  quantity: number;
}

export class UpsertM09IntegrationDto {
  @IsString()
  integration_code: string;

  @IsString()
  name: string;

  @IsIn([
    'WEIGHBRIDGE_XK315A',
    'WINDOWS_GATEWAY',
    'EMAIL_SMTP',
    'SMS_GATEWAY',
    'WHATSAPP_API',
    'PAYMENT_GATEWAY',
    'WEBHOOK',
  ])
  integration_type: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsIn(['DEVELOPMENT', 'STAGING', 'PRODUCTION'])
  environment?: string;

  @IsString()
  endpoint_or_port: string;

  @IsOptional()
  @IsObject()
  config_json?: Record<string, any>;

  @IsOptional()
  @IsString()
  credential_ref?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: string;
}
