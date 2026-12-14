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

export class CreateFarmerPaymentDto {
  @IsUUID()
  farmer_id: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsIn(['SETTLEMENT', 'ADVANCE'])
  payment_type: string;

  @IsIn(['CASH', 'BANK_TRANSFER', 'CHEQUE'])
  payment_method: string;

  @IsDateString()
  payment_date: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount_lkr: number;

  @IsOptional()
  @IsString()
  bank_name?: string;

  @IsOptional()
  @IsString()
  bank_reference?: string;

  @IsOptional()
  @IsString()
  cheque_number?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReviewFarmerPaymentDto {
  @IsString()
  approval_notes: string;
}

export class AllocateFarmerPaymentDto {
  @IsUUID()
  purchase_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  allocated_amount_lkr: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ReverseFarmerPaymentDto {
  @IsString()
  reason: string;
}
