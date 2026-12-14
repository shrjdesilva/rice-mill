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
import { Type } from 'class-transformer';

export class CreateEmployeeAdvanceDto {
  @IsUUID()
  employee_id: string;

  @IsDateString()
  request_date: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount_lkr: number;

  @IsString()
  reason: string;
}

export class CreateEmployeeLoanDto {
  @IsUUID()
  employee_id: string;

  @IsDateString()
  start_date: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  principal_lkr: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  monthly_installment_lkr: number;

  @IsString()
  purpose: string;
}

export class RecordLoanRepaymentDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  repayment_lkr: number;
}

export class CreatePerformanceReviewDto {
  @IsUUID()
  employee_id: string;

  @IsString()
  review_period: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @IsOptional()
  @IsString()
  strengths?: string;

  @IsOptional()
  @IsString()
  improvement_areas?: string;
}

export class UploadEmployeeDocumentDto {
  @IsUUID()
  employee_id: string;

  @IsIn(['NIC_COPY', 'APPOINTMENT_LETTER', 'BANK_BOOK', 'MEDICAL', 'GN_CERTIFICATE', 'OTHER'])
  category: string;

  @IsString()
  title: string;

  @IsString()
  file_name: string;

  @IsString()
  mime_type: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  file_size_bytes: number;

  @IsString()
  storage_ref: string;

  @IsOptional()
  @IsDateString()
  expiry_date?: string;
}
