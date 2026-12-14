import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateRiceProductDto {
  @IsString()
  sku_code: string;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  brand_name?: string;

  @IsIn(['BRANDED', 'BULK_UNBRANDED'])
  sales_model: string;

  @IsString()
  rice_variety: string;

  @IsOptional()
  @IsString()
  grade?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  bag_size_kg: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  wholesale_price_lkr: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  retail_price_lkr: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateShopDto {
  @IsString()
  shop_name: string;

  @IsString()
  owner_name: string;

  @IsOptional()
  @IsString()
  business_reg_no?: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  territory?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  gps_latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  gps_longitude?: number;

  @IsOptional()
  @IsIn(['WHOLESALE', 'RETAIL', 'SUPERMARKET', 'HOTEL_HORECA', 'DISTRIBUTOR'])
  shop_category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  credit_limit_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  credit_days?: number;

  @IsOptional()
  @IsDateString()
  credit_expiry_date?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReviewShopDto {
  @IsString()
  approval_notes: string;
}

export class UpdateShopCreditDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  credit_limit_lkr: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  credit_days: number;

  @IsOptional()
  @IsDateString()
  credit_expiry_date?: string;

  @IsIn(['ACTIVE', 'SUSPENDED', 'CASH_ONLY'])
  credit_status: string;
}

export class RecordShopVisitDto {
  @IsUUID()
  shop_id: string;

  @IsOptional()
  @IsString()
  client_sync_id?: string;

  @IsDateString()
  visit_date: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  gps_latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  gps_longitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  physical_stock_bags?: number;

  @IsOptional()
  @IsString()
  stock_condition_notes?: string;

  @IsOptional()
  @IsBoolean()
  order_requested?: boolean;

  @IsOptional()
  @IsBoolean()
  return_requested?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  collection_lkr?: number;

  @IsOptional()
  @IsDateString()
  next_followup_date?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
