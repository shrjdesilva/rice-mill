import {
  IsString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
  Max,
  IsArray,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  OwnershipType,
  PaddyLotStatus,
  MovementType,
  BatchType,
  BatchStatus,
  OutputType,
} from '../entities/inventory-production.entity.js';

export class CreatePaddyLotDto {
  @IsString()
  lot_number: string;

  @IsUUID()
  mill_id: string;

  @IsString()
  warehouse_name: string;

  @IsEnum(OwnershipType)
  ownership_type: OwnershipType;

  @IsOptional()
  @IsString()
  owner_reference?: string;

  @IsOptional()
  @IsString()
  owner_name?: string;

  @IsString()
  paddy_variety: string;

  @IsOptional()
  @IsString()
  grade_code?: string;

  @IsNumber()
  @Min(0.01)
  quantity_received_kg: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  moisture_percent?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  unit_cost_lkr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdatePaddyLotStatusDto {
  @IsEnum(PaddyLotStatus)
  status: PaddyLotStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateStockMovementDto {
  @IsUUID()
  paddy_lot_id: string;

  @IsEnum(MovementType)
  movement_type: MovementType;

  @IsNumber()
  @Min(0.01)
  quantity_kg: number;

  @IsString()
  from_location: string;

  @IsString()
  to_location: string;

  @IsOptional()
  @IsString()
  source_transaction?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReverseStockMovementDto {
  @IsString()
  reason: string;
}

export class CreateProductionBatchDto {
  @IsString()
  batch_number: string;

  @IsUUID()
  mill_id: string;

  @IsString()
  warehouse_name: string;

  @IsEnum(BatchType)
  batch_type: BatchType;

  @IsUUID()
  paddy_lot_id: string;

  @IsNumber()
  @Min(0.01)
  input_quantity_kg: number;

  @IsOptional()
  @IsString()
  customer_job_ref?: string;

  @IsOptional()
  @IsString()
  customer_name?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  recovery_benchmark_percent?: number;

  @IsOptional()
  @IsString()
  machine_name?: string;

  @IsOptional()
  @IsString()
  operator_name?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  milling_fee_lkr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateBatchStatusDto {
  @IsEnum(BatchStatus)
  status: BatchStatus;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  moisture_output_percent?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ProductionOutputItemDto {
  @IsEnum(OutputType)
  output_type: OutputType;

  @IsNumber()
  @Min(0.01)
  quantity_kg: number;

  @IsOptional()
  @IsString()
  quality_grade?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  moisture_percent?: number;

  @IsString()
  target_warehouse: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordProductionOutputsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ProductionOutputItemDto)
  outputs: ProductionOutputItemDto[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  explained_loss_kg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  moisture_output_percent?: number;

  @IsOptional()
  @IsString()
  investigation_notes?: string;
}

export class ReviewVarianceDto {
  @IsEnum(['APPROVED', 'REJECTED'])
  decision: 'APPROVED' | 'REJECTED';

  @IsString()
  investigation_notes: string;
}
