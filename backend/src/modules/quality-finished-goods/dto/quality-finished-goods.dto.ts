import {
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import {
  QualityInspectionDecision,
} from '../entities/quality-finished-goods.entity.js';

export class CreateFinishedGoodsLotDto {
  @IsUUID()
  source_production_output_id: string;

  @IsNumber()
  @Min(0.01)
  quantity_kg: number;

  @IsOptional()
  @IsString()
  product_sku?: string;

  @IsOptional()
  @IsString()
  brand_name?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordQualityInspectionDto {
  @IsEnum(QualityInspectionDecision)
  decision: QualityInspectionDecision;

  @IsString()
  reason: string;

  @IsOptional()
  @IsObject()
  measurements?: Record<string, unknown>;
}

export class CreatePackagingRunDto {
  @IsUUID()
  source_finished_goods_lot_id: string;

  @IsNumber()
  @Min(0.01)
  package_size_kg: number;

  @IsInt()
  @Min(1)
  package_count: number;

  @IsOptional()
  @IsString()
  product_sku?: string;

  @IsOptional()
  @IsString()
  brand_name?: string;

  @IsOptional()
  @IsString()
  packaging_material?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
