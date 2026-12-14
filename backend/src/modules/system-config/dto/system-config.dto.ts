import { IsDefined, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';

export const SYSTEM_CONFIG_CATEGORIES = [
  'general',
  'company',
  'mill',
  'financial_year',
  'currency',
  'uom',
  'numbering',
  'tax',
  'business_rules',
  'notifications',
] as const;

export class ListSystemConfigDto {
  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;
}

export class UpsertSystemConfigDto {
  @IsIn(SYSTEM_CONFIG_CATEGORIES)
  category: string;

  @IsString()
  config_key: string;

  @IsDefined()
  config_value: Record<string, unknown> | string | number | boolean;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
