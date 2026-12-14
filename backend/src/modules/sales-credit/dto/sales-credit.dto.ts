import { Type } from 'class-transformer';
import {
  ArrayMinSize,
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

export class SalesOrderItemDto {
  @IsUUID()
  product_id: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  qty_bags: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  unit_price_lkr?: number;
}

export class CreateSalesOrderDto {
  @IsUUID()
  mill_id: string;

  @IsUUID()
  shop_id: string;

  @IsDateString()
  order_date: string;

  @IsIn(['CASH', 'CREDIT'])
  sale_type: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SalesOrderItemDto)
  items: SalesOrderItemDto[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discount_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tax_lkr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ApproveCreditExceptionDto {
  @IsString()
  notes: string;
}

export class CreateDeliveryDto {
  @IsUUID()
  sales_order_id: string;

  @IsString()
  vehicle_number: string;

  @IsString()
  driver_name: string;

  @IsOptional()
  @IsString()
  route_name?: string;

  @IsDateString()
  dispatch_date: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ConfirmPodDto {
  @IsString()
  pod_receiver_name: string;
}

export class CreateShopReturnDto {
  @IsUUID()
  original_invoice_id: string;

  @IsDateString()
  return_date: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  returned_qty_bags: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  valuation_amount_lkr: number;

  @IsString()
  reason: string;
}

export class InspectAndCreditReturnDto {
  @IsIn(['QC_PASSED_RESTOCK', 'QC_DOWNGRADED', 'QC_REJECTED_SCRAP'])
  qc_disposition: string;

  @IsString()
  qc_notes: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  credit_note_amount_lkr: number;
}

export class RecordCustomerReceiptDto {
  @IsUUID()
  shop_id: string;

  @IsDateString()
  receipt_date: string;

  @IsIn(['CASH', 'BANK_TRANSFER', 'CHEQUE'])
  payment_method: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount_lkr: number;

  @IsOptional()
  @IsString()
  cheque_number?: string;

  @IsOptional()
  @IsString()
  bank_name?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class AllocateReceiptDto {
  @IsUUID()
  invoice_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  allocated_amount_lkr: number;
}

export class BounceChequeDto {
  @IsString()
  bounced_reason: string;
}
