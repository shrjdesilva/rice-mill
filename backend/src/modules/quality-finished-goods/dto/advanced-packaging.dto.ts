import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBagSizeDto {
  @IsString()
  code: string;

  @IsString()
  label: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  weight_kg: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  underweight_tolerance_g?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  overweight_tolerance_g?: number;
}

export class CreateBagDesignDto {
  @IsString()
  brand_name: string;

  @IsString()
  rice_product_name: string;

  @IsUUID()
  bag_size_id: string;

  @IsIn(['PP_WOVEN', 'LAMINATED_BOPP', 'KRAFT_PAPER', 'JUTE', 'LDPE'])
  bag_material: string;

  @IsString()
  design_name: string;

  @IsOptional()
  @IsString()
  printing_version?: string;

  @IsOptional()
  @IsUUID()
  supplier_id?: string;

  @IsOptional()
  @IsString()
  supplier_name?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  purchase_price_lkr: number;

  @IsOptional()
  @IsIn(['EAN13', 'CODE128', 'QR'])
  barcode_format?: string;
}

export class CreatePackagingMaterialDto {
  @IsUUID()
  mill_id: string;

  @IsString()
  name: string;

  @IsIn(['EMPTY_BAG', 'PRINTED_PACKAGING', 'LABEL', 'STITCHING_THREAD', 'CONSUMABLE'])
  category: string;

  @IsOptional()
  @IsUUID()
  bag_size_id?: string;

  @IsOptional()
  @IsUUID()
  bag_design_id?: string;

  @IsOptional()
  @IsString()
  unit_of_measure?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unit_cost_lkr: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  opening_stock_qty?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  reorder_level_qty?: number;
}

export class RecordMaterialMovementDto {
  @IsIn(['RECEIPT', 'ISSUE', 'RETURN', 'WASTAGE'])
  movement_type: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreatePackingOrderDto {
  @IsUUID()
  mill_id: string;

  @IsUUID()
  source_finished_goods_lot_id: string;

  @IsOptional()
  @IsUUID()
  source_production_batch_id?: string;

  @IsOptional()
  @IsString()
  source_paddy_batch_ref?: string;

  @IsString()
  rice_product_name: string;

  @IsOptional()
  @IsString()
  brand_name?: string;

  @IsUUID()
  bag_size_id: string;

  @IsOptional()
  @IsUUID()
  bag_design_id?: string;

  @IsOptional()
  @IsUUID()
  packaging_material_id?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.5)
  rice_input_kg: number;

  @IsOptional()
  @IsString()
  packing_line?: string;

  @IsString()
  operator_name: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordPackingOutputDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  actual_completed_bags: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  remaining_loose_rice_kg?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  damaged_bags?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  material_wastage_qty?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordWeightCheckDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sample_number: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  actual_weight_kg: number;

  @IsOptional()
  @IsBoolean()
  reject_package?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ApprovePackingOrderDto {
  @IsOptional()
  @IsBoolean()
  acknowledge_variance?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateRepackingOrderDto {
  @IsUUID()
  mill_id: string;

  @IsUUID()
  source_packed_lot_id: string;

  @IsIn(['REPACK', 'BAG_REPLACEMENT', 'DAMAGED_WRITE_OFF'])
  action_type: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  damaged_bags_count: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  repacked_bags_count: number;

  @IsOptional()
  @IsUUID()
  target_bag_size_id?: string;

  @IsOptional()
  @IsUUID()
  replacement_material_id?: string;

  @IsOptional()
  @IsIn(['PASSED', 'QUARANTINED'])
  qc_status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  repacking_cost_lkr?: number;

  @IsString()
  reason: string;
}
