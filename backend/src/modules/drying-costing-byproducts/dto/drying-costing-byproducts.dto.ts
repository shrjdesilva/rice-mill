import { Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class CreateDryingBatchDto {
  @IsUUID()
  mill_id: string;

  @IsUUID()
  paddy_lot_id: string;

  @IsString()
  dryer_name: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  input_quantity_kg: number;

  @Type(() => Number)
  @IsNumber()
  @Min(5)
  @Max(45)
  initial_moisture_percent: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(5)
  @Max(25)
  target_moisture_percent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  temperature_celsius?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  fuel_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  electricity_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  labour_cost_lkr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CompleteDryingBatchDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  output_quantity_kg: number;

  @Type(() => Number)
  @IsNumber()
  @Min(5)
  @Max(35)
  final_moisture_percent: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  fuel_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  electricity_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  labour_cost_lkr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpsertProductionBatchCostDto {
  @IsUUID()
  production_batch_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  paddy_cost_lkr: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  transport_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  drying_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  labour_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  electricity_fuel_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  machine_overhead_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  packaging_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  byproduct_credit_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  output_rice_kg?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateByProductLotDto {
  @IsUUID()
  mill_id: string;

  @IsOptional()
  @IsUUID()
  production_batch_id?: string;

  @IsOptional()
  @IsUUID()
  source_production_output_id?: string;

  @IsIn(['BRAN', 'HUSK', 'BROKEN_RICE', 'OTHER_BYPRODUCT'])
  byproduct_type: string;

  @IsIn(['COMPANY_OWNED_BYPRODUCT', 'CUSTOMER_OWNED_BYPRODUCT'])
  ownership_type: string;

  @IsOptional()
  @IsString()
  owner_reference?: string;

  @IsOptional()
  @IsString()
  owner_name?: string;

  @IsOptional()
  @IsIn(['COMPANY_RETAINED', 'RETURNED_TO_CUSTOMER', 'OFFSET_MILLING_FEE'])
  settlement_policy?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  quantity_kg: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unit_valuation_lkr?: number;

  @IsOptional()
  @IsString()
  warehouse_name?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class DispatchByProductDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  quantity_kg: number;

  @IsIn(['SETTLED_TO_CUSTOMER', 'SOLD'])
  disposition: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
