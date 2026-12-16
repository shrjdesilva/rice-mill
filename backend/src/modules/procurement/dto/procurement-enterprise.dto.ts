import {
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RecordM13FieldVsMillWeightsDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimated_field_qty_kg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  actual_field_weight_kg?: number;

  @IsNumber()
  @Min(0.01)
  mill_gross_weight_kg: number;

  @IsNumber()
  @Min(0)
  mill_tare_weight_kg: number;

  @IsNumber()
  @Min(0)
  mill_accepted_qty_kg: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  rejected_qty_kg?: number;

  @IsOptional()
  @IsUUID()
  vehicle_id?: string;

  @IsOptional()
  @IsUUID()
  driver_id?: string;

  @IsOptional()
  @IsString()
  investigation_explanation?: string;

  @IsOptional()
  @IsString()
  evidence_note?: string;
}

export class DecideM13DiscrepancyDto {
  @IsIn(['APPROVE_HOLD_RELEASED', 'REJECT'])
  decision: string;

  @IsString()
  decision_notes: string;
}

export class PaymentInstallmentInputDto {
  @IsDateString()
  due_date: string;

  @IsNumber()
  @Min(0.01)
  scheduled_amount_lkr: number;
}

export class ConfigureM13PaymentScheduleDto {
  @IsIn(['FULL', 'PARTIAL', 'SCHEDULED'])
  arrangement_type: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentInstallmentInputDto)
  installments: PaymentInstallmentInputDto[];
}

export class RequestM13FarmerAdvanceDto {
  @IsUUID()
  farmer_id: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsString()
  agreement_ref?: string;

  @IsOptional()
  @IsString()
  idempotency_key?: string;

  @IsNumber()
  @Min(1)
  requested_amount_lkr: number;

  @IsString()
  reason: string;
}

export class AllocateM13AdvanceDto {
  @IsUUID()
  purchase_id: string;

  @IsNumber()
  @Min(0.01)
  allocated_amount_lkr: number;
}

export class ReceiveM13CustomerMillingDto {
  @IsUUID()
  mill_id: string;

  @IsString()
  customer_name: string;

  @IsString()
  customer_phone: string;

  @IsString()
  contract_ref: string;

  @IsUUID()
  variety_id: string;

  @IsOptional()
  @IsString()
  vehicle_number?: string;

  @IsNumber()
  @Min(0.01)
  gross_weight_kg: number;

  @IsNumber()
  @Min(0)
  tare_weight_kg: number;

  @IsNumber()
  @Min(0)
  accepted_qty_kg: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  rejected_qty_kg?: number;

  @IsNumber()
  @Min(0)
  moisture_percent: number;

  @IsOptional()
  @IsIn(['CUSTOMER', 'MILL', 'SHARED'])
  whole_rice_owner?: string;

  @IsOptional()
  @IsIn(['CUSTOMER', 'MILL', 'SHARED'])
  broken_rice_owner?: string;

  @IsOptional()
  @IsIn(['CUSTOMER', 'MILL', 'SHARED'])
  bran_owner?: string;

  @IsOptional()
  @IsIn(['CUSTOMER', 'MILL', 'SHARED'])
  husk_owner?: string;

  @IsNumber()
  @Min(0)
  milling_fee_lkr: number;
}
