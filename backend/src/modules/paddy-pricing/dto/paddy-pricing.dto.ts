import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class CreatePaddyVarietyDto {
  @IsString()
  variety_code: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsIn(['NADU', 'SAMBA', 'KEERI_SAMBA', 'RED_RAW', 'WHITE_RAW', 'SPECIALTY'])
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(90)
  default_recovery_benchmark_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(5)
  @Max(30)
  standard_moisture_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(40)
  max_moisture_percent?: number;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdatePaddyVarietyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsIn(['NADU', 'SAMBA', 'KEERI_SAMBA', 'RED_RAW', 'WHITE_RAW', 'SPECIALTY'])
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(90)
  default_recovery_benchmark_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(5)
  @Max(30)
  standard_moisture_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(40)
  max_moisture_percent?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}

export class CreatePaddyPriceRuleDto {
  @IsUUID()
  variety_id: string;

  @IsOptional()
  @IsIn(['GRADE_A', 'GRADE_B', 'GRADE_C', 'STANDARD'])
  quality_grade?: string;

  @IsOptional()
  @IsIn(['MAHA', 'YALA', 'ALL'])
  season?: string;

  @IsOptional()
  @IsString()
  location_district?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  base_price_per_kg_lkr: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(5)
  @Max(30)
  standard_moisture_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(40)
  max_moisture_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(20)
  moisture_deduction_percent_per_point?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(20)
  foreign_matter_deduction_percent?: number;

  @IsDateString()
  effective_from: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ListPaddyPriceRulesDto {
  @IsOptional()
  @IsUUID()
  variety_id?: string;

  @IsOptional()
  @IsString()
  approval_status?: string;

  @IsOptional()
  @IsString()
  season?: string;
}

export class ReviewPaddyPriceRuleDto {
  @IsString()
  approval_notes: string;
}

export class CalculatePaddyPriceDto {
  @IsUUID()
  variety_id: string;

  @IsOptional()
  @IsIn(['GRADE_A', 'GRADE_B', 'GRADE_C', 'STANDARD'])
  quality_grade?: string;

  @IsOptional()
  @IsIn(['MAHA', 'YALA', 'ALL'])
  season?: string;

  @IsOptional()
  @IsString()
  location_district?: string;

  @IsOptional()
  @IsDateString()
  effective_date?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  net_weight_kg: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(45)
  moisture_percent: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(25)
  foreign_matter_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  negotiated_rate_per_kg_lkr?: number;
}
