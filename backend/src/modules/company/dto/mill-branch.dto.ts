import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RegisterM02MillDto {
  @IsUUID()
  company_id: string;

  @IsOptional()
  @IsString()
  mill_code?: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  mill_type?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  manager_name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  gps_latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  gps_longitude?: number;
}

export class RegisterM02BranchDto {
  @IsUUID()
  company_id: string;

  @IsUUID()
  mill_id: string;

  @IsOptional()
  @IsString()
  branch_code?: string;

  @IsString()
  name: string;

  @IsString()
  branch_type: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  manager_name?: string;
}

export class CreateMillCapacityDto {
  @IsIn(['PADDY_STORAGE', 'FINISHED_RICE_STORAGE', 'DRYING', 'MILLING', 'PACKAGING'])
  category: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  capacity_value: number;

  @IsIn(['KG', 'MT', 'BAGS'])
  unit: string;

  @IsIn(['TOTAL', 'PER_HOUR', 'PER_DAY', 'PER_SHIFT'])
  time_basis: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateMillInfrastructureDto {
  @IsIn(['PRODUCTION_LINE', 'ELECTRICAL', 'UTILITY', 'LOADING_BAY', 'WEIGHBRIDGE'])
  category: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  specification?: string;
}

export class CreateMillScheduleDto {
  @IsIn([
    'WORKING_HOURS',
    'SHIFT',
    'RECEIVING',
    'DRYING',
    'MILLING',
    'PACKING',
    'HOLIDAY',
    'PLANNED_SHUTDOWN',
  ])
  schedule_type: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  operating_days?: string;

  @IsOptional()
  @IsString()
  start_time?: string;

  @IsOptional()
  @IsString()
  end_time?: string;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;
}

export class CreateMillDepartmentDto {
  @IsString()
  department_code: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  head_name?: string;
}

export class CreateEmployeeLocationAssignmentDto {
  @IsUUID()
  employee_id: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsUUID()
  branch_id?: string;

  @IsIn(['PRIMARY', 'AUTHORIZED', 'TEMPORARY', 'TRANSFER'])
  assignment_type: string;

  @IsDateString()
  start_date: string;

  @IsOptional()
  @IsDateString()
  end_date?: string;

  @IsOptional()
  @IsString()
  reporting_manager_name?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordShutdownDto {
  @IsIn(['TEMPORARILY_CLOSED', 'MAINTENANCE_SHUTDOWN', 'SUSPENDED', 'PERMANENTLY_CLOSED'])
  shutdown_type: string;

  @IsString()
  reason: string;

  @IsDateString()
  start_date: string;

  @IsOptional()
  @IsDateString()
  planned_reopen_date?: string;

  @IsString()
  responsible_person: string;
}

export class ReopenMillDto {
  @IsString()
  reason: string;
}

export class CreateInterMillTransferDto {
  @IsIn(['INTER_MILL', 'MILL_TO_BRANCH', 'BRANCH_RETURN'])
  transfer_type: string;

  @IsUUID()
  source_mill_id: string;

  @IsOptional()
  @IsUUID()
  dest_mill_id?: string;

  @IsOptional()
  @IsUUID()
  dest_branch_id?: string;

  @IsString()
  item_description: string;

  @IsOptional()
  @IsIn(['COMPANY_OWNED', 'CUSTOMER_OWNED'])
  ownership_type?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  quantity_kg: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReceiveTransferDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  received_kg: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpsertMillBusinessConfigDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  default_yield_benchmark_pct?: number;

  @IsOptional()
  @IsBoolean()
  allow_customer_milling?: boolean;

  @IsOptional()
  @IsBoolean()
  allow_inter_mill_transfers?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  default_shift_hours?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
