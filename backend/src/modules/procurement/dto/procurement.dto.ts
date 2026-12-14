import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

// Fleet & Transport DTOs (M15)
export class CreateVehicleDto {
  @IsString()
  registration_number: string;

  @IsOptional()
  @IsIn(['LORRY', 'TRACTOR', 'TIPPER', 'VAN', 'EXTERNAL_HIRED'])
  vehicle_type?: string;

  @IsOptional()
  @IsIn(['COMPANY_OWNED', 'EXTERNAL_HIRED'])
  ownership_type?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  capacity_kg?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tare_weight_kg?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateDriverDto {
  @IsString()
  full_name: string;

  @IsString()
  license_number: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateTransportTripDto {
  @IsUUID()
  mill_id: string;

  @IsOptional()
  @IsIn(['FIELD_COLLECTION', 'PADDY_DELIVERY', 'PRODUCT_DELIVERY', 'INTER_MILL_TRANSFER'])
  trip_type?: string;

  @IsUUID()
  vehicle_id: string;

  @IsUUID()
  driver_id: string;

  @IsString()
  origin_location: string;

  @IsString()
  destination_location: string;

  @IsDateString()
  trip_date: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  fuel_cost_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  driver_advance_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  other_expenses_lkr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

// Weighbridge DTOs (M14)
export class CreateWeighbridgeDeviceDto {
  @IsUUID()
  mill_id: string;

  @IsString()
  device_code: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  com_port?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  baud_rate?: number;

  @IsOptional()
  @IsDateString()
  last_calibration_date?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateWeighbridgeTicketDto {
  @IsUUID()
  mill_id: string;

  @IsOptional()
  @IsUUID()
  device_id?: string;

  @IsOptional()
  @IsIn(['HARDWARE_SERIAL', 'MANUAL_AUTHORIZED'])
  entry_mode?: string;

  @IsString()
  vehicle_number: string;

  @IsOptional()
  @IsString()
  driver_name?: string;

  @IsOptional()
  @IsUUID()
  farmer_id?: string;

  @IsOptional()
  @IsUUID()
  trip_id?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  gross_weight_kg: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tare_weight_kg?: number;

  @IsOptional()
  @IsString()
  raw_serial_payload?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CompleteTareWeightDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tare_weight_kg: number;

  @IsOptional()
  @IsString()
  raw_serial_payload?: string;
}

export class VoidWeighbridgeTicketDto {
  @IsString()
  void_reason: string;
}

// Paddy Procurement DTOs (M13)
export class CreatePaddyPurchaseDto {
  @IsUUID()
  mill_id: string;

  @IsIn(['FIELD_COLLECTION', 'MILL_GATE'])
  procurement_mode: string;

  @IsDateString()
  purchase_date: string;

  @IsUUID()
  farmer_id: string;

  @IsOptional()
  @IsUUID()
  farm_id?: string;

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
  @IsUUID()
  weighbridge_ticket_id?: string;

  @IsOptional()
  @IsUUID()
  trip_id?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  gross_weight_kg: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tare_weight_kg: number;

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

  @IsOptional()
  @IsString()
  target_warehouse?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReviewPurchaseDto {
  @IsString()
  approval_notes: string;
}
