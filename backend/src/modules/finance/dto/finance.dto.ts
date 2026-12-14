import { Type } from 'class-transformer';
import {
  ArrayMinSize,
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

export class CreateAccountDto {
  @IsString()
  account_code: string;

  @IsString()
  account_name: string;

  @IsIn(['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'])
  account_type: string;

  @IsOptional()
  @IsString()
  sub_type?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class JournalLineInputDto {
  @IsUUID()
  account_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  debit_lkr: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  credit_lkr: number;

  @IsOptional()
  @IsString()
  line_description?: string;
}

export class CreateJournalEntryDto {
  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsDateString()
  entry_date: string;

  @IsOptional()
  @IsString()
  reference_type?: string;

  @IsOptional()
  @IsUUID()
  reference_id?: string;

  @IsString()
  description: string;

  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => JournalLineInputDto)
  lines: JournalLineInputDto[];
}

export class ReverseJournalDto {
  @IsString()
  reason: string;
}
