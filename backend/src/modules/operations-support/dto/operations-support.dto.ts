import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateSupplierDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsIn(['PACKAGING', 'SPARE_PARTS', 'FUEL', 'CHEMICALS', 'SERVICES', 'GENERAL'])
  category?: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  tax_reg_no?: string;
}

export class CreateSupplierPoDto {
  @IsUUID()
  mill_id: string;

  @IsUUID()
  supplier_id: string;

  @IsDateString()
  po_date: string;

  @IsString()
  description: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  total_amount_lkr: number;
}

export class ThreeWayMatchPoDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  grn_received_amount_lkr: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  invoiced_amount_lkr: number;
}

export class CreateMachineDto {
  @IsUUID()
  mill_id: string;

  @IsString()
  name: string;

  @IsIn([
    'CLEANER',
    'DRYER',
    'DEHUSKER',
    'WHITENER',
    'POLISHER',
    'COLOR_SORTER',
    'BOILER',
    'PACKING_LINE',
  ])
  machine_type: string;

  @IsOptional()
  @IsDateString()
  next_service_date?: string;
}

export class CreateWorkOrderDto {
  @IsUUID()
  mill_id: string;

  @IsUUID()
  machine_id: string;

  @IsIn(['PREVENTIVE', 'BREAKDOWN'])
  maintenance_type: string;

  @IsDateString()
  reported_date: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CompleteWorkOrderDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  downtime_hours: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  spare_parts_cost_lkr: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  labour_cost_lkr: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordUtilityLogDto {
  @IsUUID()
  mill_id: string;

  @IsDateString()
  log_date: string;

  @IsIn(['ELECTRICITY', 'FUEL', 'BOILER', 'WATER'])
  utility_type: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  meter_reading_start?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  meter_reading_end?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  consumption_units?: number;

  @IsOptional()
  @IsString()
  unit_of_measure?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unit_rate_lkr: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
