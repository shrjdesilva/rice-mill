import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RegisterM03WarehouseDto {
  @IsUUID()
  branch_id: string;

  @IsOptional()
  @IsString()
  warehouse_code?: string;

  @IsString()
  name: string;

  @IsIn(['PADDY', 'FINISHED_RICE', 'BY_PRODUCTS', 'PACKAGING_MATERIALS', 'SPARE_PARTS', 'QUARANTINE'])
  warehouse_type: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  capacity_kg: number;

  @IsOptional()
  @IsIn(['SEGREGATED', 'COMPANY_ONLY', 'CUSTOMER_ONLY'])
  ownership_policy?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  manager_name?: string;
}

export class CreateWarehouseZoneDto {
  @IsString()
  zone_code: string;

  @IsString()
  name: string;

  @IsIn(['PADDY', 'FINISHED_RICE', 'BY_PRODUCTS', 'PACKAGING', 'SPARE_PARTS', 'QUARANTINE', 'DISPATCH'])
  zone_type: string;

  @IsOptional()
  @IsIn(['ANY', 'COMPANY_OWNED_ONLY', 'CUSTOMER_OWNED_ONLY'])
  ownership_restriction?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  capacity_kg: number;

  @IsOptional()
  @IsBoolean()
  is_quarantine?: boolean;
}

export class CreateWarehouseBinDto {
  @IsUUID()
  zone_id: string;

  @IsString()
  bin_code: string;

  @IsString()
  label: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  capacity_kg: number;
}

export class CreateWarehouseTransferDto {
  @IsUUID()
  source_warehouse_id: string;

  @IsUUID()
  dest_warehouse_id: string;

  @IsOptional()
  @IsUUID()
  source_bin_id?: string;

  @IsOptional()
  @IsUUID()
  dest_bin_id?: string;

  @IsString()
  item_description: string;

  @IsIn(['COMPANY_OWNED', 'CUSTOMER_OWNED'])
  ownership_type: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  quantity_kg: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordWarehouseAuditDto {
  @IsDateString()
  audit_date: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  book_quantity_kg: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  physical_quantity_kg: number;

  @IsOptional()
  @IsString()
  findings?: string;
}
