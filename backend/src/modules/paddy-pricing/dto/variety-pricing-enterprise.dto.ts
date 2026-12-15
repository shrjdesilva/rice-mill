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

export class CreateM12QualityGradeDto {
  @IsString()
  grade_code: string;

  @IsString()
  grade_name: string;

  @IsOptional()
  @IsUUID()
  applicable_variety_id?: string;

  @IsOptional()
  @IsObject()
  inspection_parameters_json?: Record<string, any>;

  @IsIn([
    'NONE',
    'FIXED_PREMIUM',
    'FIXED_DEDUCTION',
    'PERCENT_PREMIUM',
    'PERCENT_DEDUCTION',
  ])
  adjustment_method: string;

  @IsNumber()
  @Min(0)
  adjustment_value: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateM12MoistureStandardDto {
  @IsString()
  standard_code: string;

  @IsOptional()
  @IsUUID()
  variety_id?: string;

  @IsNumber()
  @Min(0)
  min_moisture_pct: number;

  @IsNumber()
  @Min(0)
  max_moisture_pct: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  rejection_threshold_pct?: number;

  @IsIn([
    'NONE',
    'FIXED_PREMIUM',
    'FIXED_DEDUCTION',
    'PERCENT_PREMIUM',
    'PERCENT_DEDUCTION',
  ])
  adjustment_method: string;

  @IsNumber()
  @Min(0)
  adjustment_value: number;

  @IsOptional()
  @IsBoolean()
  allow_stacking?: boolean;

  @IsDateString()
  effective_from: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;
}

export class CreateM12LocationRuleDto {
  @IsString()
  rule_code: string;

  @IsString()
  district: string;

  @IsOptional()
  @IsString()
  divisional_area?: string;

  @IsOptional()
  @IsString()
  collection_zone?: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsUUID()
  variety_id?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  priority_order?: number;

  @IsIn([
    'FIXED_PREMIUM',
    'FIXED_DEDUCTION',
    'PERCENT_PREMIUM',
    'PERCENT_DEDUCTION',
  ])
  adjustment_method: string;

  @IsNumber()
  @Min(0)
  adjustment_value: number;

  @IsDateString()
  effective_from: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;
}

export class CreateM12FarmerAgreementDto {
  @IsUUID()
  farmer_id: string;

  @IsOptional()
  @IsUUID()
  farm_id?: string;

  @IsUUID()
  variety_id: string;

  @IsNumber()
  @Min(0.01)
  negotiated_rate_per_kg: number;

  @IsNumber()
  @Min(1)
  max_quantity_kg: number;

  @IsOptional()
  @IsBoolean()
  override_general_pricing?: boolean;

  @IsDateString()
  effective_from: string;

  @IsDateString()
  effective_to: string;

  @IsString()
  reason: string;
}

export class SimulateM12PricingDto {
  @IsUUID()
  variety_id: string;

  @IsNumber()
  @Min(1)
  quantity_kg: number;

  @IsOptional()
  @IsString()
  grade_code?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  moisture_pct?: number;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  season?: string;

  @IsOptional()
  @IsUUID()
  farmer_id?: string;

  @IsOptional()
  @IsDateString()
  procurement_date?: string;
}
