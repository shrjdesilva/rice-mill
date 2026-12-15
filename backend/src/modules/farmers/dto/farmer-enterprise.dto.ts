import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateM11SeasonDto {
  @IsString()
  season_code: string;

  @IsString()
  name: string;

  @IsIn(['YALA', 'MAHA', 'CUSTOM'])
  season_type: string;

  @IsInt()
  @Min(2020)
  season_year: number;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;
}

export class CreateM11CultivationDto {
  @IsUUID()
  farmer_id: string;

  @IsUUID()
  farm_id: string;

  @IsUUID()
  season_id: string;

  @IsString()
  paddy_variety: string;

  @IsNumber()
  @Min(0.01)
  cultivated_extent: number;

  @IsOptional()
  @IsIn(['ACRES', 'HECTARES', 'PERCHES'])
  extent_unit?: string;

  @IsOptional()
  @IsDateString()
  planting_date?: string;

  @IsOptional()
  @IsDateString()
  expected_harvest_date?: string;

  @IsNumber()
  @Min(0)
  expected_quantity_kg: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RecordM11ActualHarvestDto {
  @IsNumber()
  @Min(0)
  actual_harvest_kg: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class AddM11FarmerDocumentDto {
  @IsUUID()
  farmer_id: string;

  @IsOptional()
  @IsUUID()
  farm_id?: string;

  @IsIn([
    'NIC_COPY',
    'LAND_DEED',
    'LEASE_AGREEMENT',
    'BANK_BOOK',
    'CULTIVATION_AGREEMENT',
    'MILLING_SERVICE_AGREEMENT',
  ])
  document_category: string;

  @IsString()
  title: string;

  @IsString()
  file_ref: string;

  @IsOptional()
  @IsDateString()
  issue_date?: string;

  @IsOptional()
  @IsDateString()
  expiry_date?: string;

  @IsOptional()
  @IsBoolean()
  is_sensitive?: boolean;
}

export class CreateM11AgreementDto {
  @IsUUID()
  farmer_id: string;

  @IsIn([
    'PADDY_PURCHASE_SUPPLY',
    'CUSTOMER_OWNED_MILLING_SERVICE',
    'CULTIVATION_ADVANCE',
  ])
  agreement_type: string;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;

  @IsString()
  terms_summary: string;
}

export class DecideM11VerificationDto {
  @IsIn(['SUBMIT', 'VERIFY', 'APPROVE', 'REJECT', 'RETURN_FOR_CORRECTION'])
  action: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
