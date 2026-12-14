import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class ListFarmersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  status?: string;
}

export class CheckDuplicateFarmerDto {
  @IsOptional()
  @IsString()
  nic_number?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  full_name?: string;
}

export class CreateFarmerDto {
  @IsString()
  full_name: string;

  @IsOptional()
  @IsString()
  nic_number?: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  alternate_phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  ds_division?: string;

  @IsOptional()
  @IsString()
  gn_division?: string;

  @IsOptional()
  @IsString()
  bank_name?: string;

  @IsOptional()
  @IsString()
  bank_branch?: string;

  @IsOptional()
  @IsString()
  bank_account_number?: string;

  @IsOptional()
  @IsString()
  bank_account_holder?: string;

  @IsOptional()
  @IsIn(['CASH', 'BANK_TRANSFER', 'CHEQUE'])
  preferred_payment_method?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateFarmerDto {
  @IsOptional()
  @IsString()
  full_name?: string;

  @IsOptional()
  @IsString()
  nic_number?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  alternate_phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  ds_division?: string;

  @IsOptional()
  @IsString()
  gn_division?: string;

  @IsOptional()
  @IsString()
  bank_name?: string;

  @IsOptional()
  @IsString()
  bank_branch?: string;

  @IsOptional()
  @IsString()
  bank_account_number?: string;

  @IsOptional()
  @IsString()
  bank_account_holder?: string;

  @IsOptional()
  @IsIn(['CASH', 'BANK_TRANSFER', 'CHEQUE'])
  preferred_payment_method?: string;

  @IsOptional()
  @IsIn(['active', 'inactive', 'blacklisted'])
  status?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateFarmDto {
  @IsString()
  farm_name: string;

  @IsOptional()
  @IsString()
  location_village?: string;

  @IsOptional()
  @IsString()
  district?: string;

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
  @IsNumber()
  @Min(0)
  land_area_acres?: number;

  @IsOptional()
  @IsString()
  primary_variety?: string;

  @IsOptional()
  @IsDateString()
  expected_harvest_date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  expected_quantity_kg?: number;

  @IsOptional()
  @IsString()
  irrigation_type?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateFarmDto {
  @IsOptional()
  @IsString()
  farm_name?: string;

  @IsOptional()
  @IsString()
  location_village?: string;

  @IsOptional()
  @IsString()
  district?: string;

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
  @IsNumber()
  @Min(0)
  land_area_acres?: number;

  @IsOptional()
  @IsString()
  primary_variety?: string;

  @IsOptional()
  @IsDateString()
  expected_harvest_date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  expected_quantity_kg?: number;

  @IsOptional()
  @IsString()
  irrigation_type?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
