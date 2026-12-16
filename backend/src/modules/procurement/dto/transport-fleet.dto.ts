import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateM15ContractorDto {
  @IsString()
  contractor_code: string;

  @IsString()
  contractor_name: string;

  @IsOptional()
  @IsString()
  contact_person?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsIn(['PER_KM', 'PER_KG', 'PER_TRIP', 'PER_STOP', 'FIXED_CONTRACT'])
  rate_model: string;

  @IsNumber()
  @Min(0)
  rate_amount_lkr: number;

  @IsDateString()
  effective_from: string;

  @IsOptional()
  @IsDateString()
  effective_to?: string;
}

export class UpdateVehicleComplianceDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  current_odometer_km?: number;

  @IsOptional()
  @IsDateString()
  insurance_expiry?: string;

  @IsOptional()
  @IsDateString()
  revenue_licence_expiry?: string;

  @IsOptional()
  @IsDateString()
  emission_test_expiry?: string;

  @IsOptional()
  @IsIn(['AVAILABLE', 'ASSIGNED', 'ON_TRIP', 'UNDER_MAINTENANCE', 'SUSPENDED', 'RETIRED', 'active'])
  status?: string;

  @IsOptional()
  @IsUUID()
  contractor_id?: string;

  @IsOptional()
  @IsIn(['DIESEL', 'PETROL', 'HYBRID', 'ELECTRIC'])
  fuel_type?: string;
}

export class UpdateDriverComplianceDto {
  @IsOptional()
  @IsDateString()
  licence_expiry?: string;

  @IsOptional()
  @IsIn(['AVAILABLE', 'ASSIGNED', 'ON_DUTY', 'OFF_DUTY', 'ON_LEAVE', 'SUSPENDED'])
  availability_status?: string;

  @IsOptional()
  @IsIn(['COMPANY_EMPLOYEE', 'HIRED_CONTRACTOR', 'FARMER_DRIVER'])
  employment_type?: string;
}

export class CreateM15TransportRequestDto {
  @IsUUID()
  mill_id: string;

  @IsIn(['M13', 'M18', 'M20', 'M24', 'M33', 'M17', 'MANAGEMENT'])
  source_module: string;

  @IsOptional()
  @IsString()
  source_transaction_ref?: string;

  @IsIn([
    'FIELD_COLLECTION',
    'FARMER_DELIVERY',
    'INTER_WAREHOUSE',
    'RICE_DELIVERY',
    'PACKAGING_TRANSFER',
    'SPECIAL_TRANSPORT',
  ])
  transport_type: string;

  @IsIn(['COMPANY_OWNED', 'CUSTOMER_OWNED'])
  ownership_classification: string;

  @IsString()
  pickup_location: string;

  @IsString()
  destination_location: string;

  @IsOptional()
  @IsString()
  material_description?: string;

  @IsNumber()
  @Min(0)
  estimated_qty_kg: number;

  @IsDateString()
  required_at: string;

  @IsOptional()
  @IsIn(['LOW', 'NORMAL', 'HIGH', 'URGENT'])
  priority?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class TripStopInputDto {
  @IsInt()
  @Min(1)
  stop_sequence: number;

  @IsIn(['FIELD_PICKUP', 'WAREHOUSE_LOAD', 'MILL_UNLOAD', 'SHOP_DELIVERY'])
  stop_type: string;

  @IsOptional()
  @IsUUID()
  farmer_id?: string;

  @IsString()
  location_name: string;

  @IsIn(['COMPANY_OWNED', 'CUSTOMER_OWNED'])
  ownership_classification: string;

  @IsNumber()
  @Min(0)
  planned_qty_kg: number;
}

export class DispatchM15TripDto {
  @IsUUID()
  mill_id: string;

  @IsOptional()
  @IsUUID()
  transport_request_id?: string;

  @IsIn([
    'FIELD_COLLECTION',
    'FARMER_DELIVERY',
    'INTER_WAREHOUSE',
    'RICE_DELIVERY',
    'PACKAGING_TRANSFER',
    'SPECIAL_TRANSPORT',
  ])
  trip_type: string;

  @IsIn(['M13', 'M18', 'M20', 'M24', 'M33', 'M17', 'MANAGEMENT'])
  source_module: string;

  @IsIn(['COMPANY_OWNED', 'CUSTOMER_OWNED'])
  ownership_classification: string;

  @IsUUID()
  vehicle_id: string;

  @IsUUID()
  driver_id: string;

  @IsOptional()
  @IsUUID()
  contractor_id?: string;

  @IsString()
  origin_location: string;

  @IsString()
  destination_location: string;

  @IsDateString()
  trip_date: string;

  @IsOptional()
  @IsDateString()
  scheduled_start_at?: string;

  @IsOptional()
  @IsDateString()
  scheduled_end_at?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  planned_load_kg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  start_odometer_km?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  driver_advance_lkr?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TripStopInputDto)
  stops?: TripStopInputDto[];

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ConfirmTripStopDto {
  @IsNumber()
  @Min(0)
  actual_qty_kg: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordM15FuelDto {
  @IsUUID()
  vehicle_id: string;

  @IsOptional()
  @IsUUID()
  trip_id?: string;

  @IsString()
  receipt_number: string;

  @IsOptional()
  @IsString()
  fuel_station?: string;

  @IsOptional()
  @IsIn(['DIESEL', 'PETROL', 'HYBRID', 'ELECTRIC'])
  fuel_type?: string;

  @IsNumber()
  @Min(0.01)
  litres: number;

  @IsNumber()
  @Min(0.01)
  price_per_litre_lkr: number;

  @IsNumber()
  @Min(0)
  odometer_km: number;

  @IsOptional()
  @IsDateString()
  fueled_at?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateM15MaintenanceDto {
  @IsUUID()
  vehicle_id: string;

  @IsIn(['PREVENTIVE', 'CORRECTIVE'])
  maintenance_type: string;

  @IsString()
  issue_description: string;

  @IsOptional()
  @IsString()
  service_vendor?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  estimated_cost_lkr?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  odometer_at_service_km?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  next_service_due_km?: number;

  @IsOptional()
  @IsDateString()
  next_service_due_date?: string;
}

export class ReleaseM15MaintenanceDto {
  @IsNumber()
  @Min(0)
  actual_cost_lkr: number;

  @IsOptional()
  @IsString()
  release_notes?: string;
}

export class AddM15TripExpenseDto {
  @IsIn([
    'FUEL',
    'TOLL',
    'DRIVER_ALLOWANCE',
    'HIRED_CHARGE',
    'LOADING_UNLOADING',
    'REPAIR',
    'OTHER',
  ])
  expense_category: string;

  @IsNumber()
  @Min(0.01)
  amount_lkr: number;

  @IsOptional()
  @IsString()
  receipt_ref?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class AllocateM15CostDto {
  @IsIn([
    'LANDED_PADDY_COST',
    'CUSTOMER_SERVICE_COST',
    'INVENTORY_TRANSFER',
    'DISTRIBUTION_EXPENSE',
  ])
  allocation_target: string;

  @IsOptional()
  @IsString()
  target_reference_id?: string;

  @IsNumber()
  @Min(0.01)
  allocated_amount_lkr: number;

  @IsOptional()
  @IsIn(['ACTUAL_TRIP_COST', 'PER_KG', 'PER_KM', 'FIXED_CONTRACT'])
  allocation_basis?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CloseM15TripDto {
  @IsNumber()
  @Min(0)
  end_odometer_km: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  actual_load_kg?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
