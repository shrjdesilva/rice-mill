import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RegisterM01CompanyDto {
  @IsString()
  legal_name: string;

  @IsOptional()
  @IsString()
  trading_name?: string;

  @IsIn(['PVT_LTD', 'PUBLIC_LTD', 'PARTNERSHIP', 'SOLE_PROPRIETORSHIP', 'COOPERATIVE'])
  company_type: string;

  @IsString()
  registration_number: string;

  @IsOptional()
  @IsDateString()
  registration_date?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  main_business_activity?: string;

  @IsOptional()
  @IsString()
  tin_number?: string;

  @IsOptional()
  @IsString()
  vat_number?: string;

  @IsOptional()
  @IsString()
  svat_number?: string;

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
  website?: string;

  @IsOptional()
  @IsString()
  currency?: string;
}

export class UpsertLegalDetailsDto {
  @IsOptional()
  @IsString()
  jurisdiction?: string;

  @IsOptional()
  @IsString()
  registrar_name?: string;

  @IsOptional()
  @IsString()
  incorporation_certificate_no?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  authorized_capital_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  issued_capital_lkr?: number;

  @IsOptional()
  @IsString()
  company_secretary?: string;

  @IsOptional()
  @IsString()
  legal_notes?: string;
}

export class CreateCompanyAddressDto {
  @IsIn(['REGISTERED', 'HEAD_OFFICE', 'BILLING', 'CORRESPONDENCE'])
  address_type: string;

  @IsString()
  address_line_1: string;

  @IsOptional()
  @IsString()
  address_line_2?: string;

  @IsString()
  city: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  province?: string;

  @IsOptional()
  @IsString()
  postal_code?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}

export class CreateCompanyContactDto {
  @IsIn(['GENERAL', 'FINANCE', 'LEGAL', 'OPERATIONS'])
  contact_type: string;

  @IsString()
  contact_name: string;

  @IsOptional()
  @IsString()
  designation?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  mobile?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;
}

export class CreateDirectorDto {
  @IsString()
  full_name: string;

  @IsString()
  nic_or_passport: string;

  @IsOptional()
  @IsString()
  designation?: string;

  @IsDateString()
  appointment_date: string;

  @IsOptional()
  @IsDateString()
  resignation_date?: string;

  @IsOptional()
  @IsBoolean()
  is_authorized_signatory?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  signing_limit_lkr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateShareholderDto {
  @IsString()
  shareholder_name: string;

  @IsIn(['INDIVIDUAL', 'CORPORATE'])
  shareholder_type: string;

  @IsString()
  nic_or_reg_no: string;

  @IsOptional()
  @IsString()
  share_class?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  shares_held: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.001)
  @Max(100)
  ownership_percentage: number;

  @IsDateString()
  effective_from: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class UploadCompanyDocumentDto {
  @IsIn(['INCORPORATION', 'TAX', 'LICENSE', 'MILL_PERMIT', 'BOARD_RESOLUTION', 'CONTRACT'])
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
  @IsString()
  checksum_sha256?: string;

  @IsOptional()
  @IsDateString()
  expiry_date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  renewal_reminder_days?: number;

  @IsOptional()
  @IsBoolean()
  restricted_access?: boolean;
}

export class AddDocumentVersionDto {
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
  @IsString()
  checksum_sha256?: string;
}

export class UpsertBrandingDto {
  @IsOptional()
  @IsString()
  logo_url?: string;

  @IsOptional()
  @IsString()
  primary_color?: string;

  @IsOptional()
  @IsString()
  accent_color?: string;

  @IsOptional()
  @IsString()
  letterhead_header?: string;

  @IsOptional()
  @IsString()
  letterhead_footer?: string;

  @IsOptional()
  @IsString()
  invoice_footer?: string;

  @IsOptional()
  @IsString()
  quotation_footer?: string;

  @IsOptional()
  @IsString()
  po_footer?: string;

  @IsOptional()
  @IsString()
  delivery_note_footer?: string;

  @IsOptional()
  @IsString()
  email_signature?: string;
}

export class CreateBusinessActivityDto {
  @IsString()
  activity_code: string;

  @IsString()
  activity_name: string;

  @IsIn(['MILLING', 'PROCUREMENT', 'WHOLESALE', 'RETAIL', 'EXPORT', 'BY_PRODUCTS'])
  category: string;

  @IsOptional()
  @IsBoolean()
  is_primary?: boolean;

  @IsOptional()
  @IsString()
  license_number?: string;
}

export class UpsertFinancialIdentityDto {
  @IsOptional()
  @IsString()
  base_currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  fiscal_year_start_month?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  fiscal_year_end_month?: number;

  @IsOptional()
  @IsString()
  tax_regime_reference?: string;

  @IsOptional()
  @IsString()
  billing_legal_name?: string;

  @IsOptional()
  @IsString()
  billing_address?: string;

  @IsOptional()
  @IsString()
  reporting_entity_code?: string;
}

export class CompanyLifecycleReasonDto {
  @IsString()
  reason: string;
}
