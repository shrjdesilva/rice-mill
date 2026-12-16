import {
  IsArray,
  IsBoolean,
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
import { Type } from 'class-transformer';

export class RegisterM14ConnectorDto {
  @IsUUID()
  mill_id: string;

  @IsString()
  connector_code: string;

  @IsString()
  host_name: string;

  @IsString()
  com_port: string;

  @IsOptional()
  @IsInt()
  baud_rate?: number;

  @IsOptional()
  @IsInt()
  data_bits?: number;

  @IsOptional()
  @IsIn(['NONE', 'EVEN', 'ODD'])
  parity?: string;

  @IsOptional()
  @IsInt()
  stop_bits?: number;

  @IsOptional()
  @IsIn(['NONE', 'RTS_CTS', 'XON_XOFF'])
  flow_control?: string;
}

export class ConnectorHeartbeatDto {
  @IsIn(['ONLINE', 'DISCONNECTED', 'ERROR'])
  status: string;

  @IsOptional()
  @IsString()
  last_error?: string;
}

export class RecordM14RawDiagnosticDto {
  @IsOptional()
  @IsUUID()
  device_id?: string;

  @IsOptional()
  @IsUUID()
  connector_id?: string;

  @IsIn(['NO_LOAD', 'KNOWN_TEST_LOAD', 'CHANGING', 'STABLE', 'REMOVAL', 'DIAGNOSTIC'])
  sample_label: string;

  @IsOptional()
  @IsString()
  raw_text?: string;

  @IsString()
  raw_hex: string;

  @IsOptional()
  @IsNumber()
  parsed_weight_kg?: number;
}

export class CreateM14SessionDto {
  @IsUUID()
  mill_id: string;

  @IsOptional()
  @IsUUID()
  device_id?: string;

  @IsOptional()
  @IsUUID()
  connector_id?: string;

  @IsString()
  vehicle_number: string;

  @IsOptional()
  @IsString()
  driver_name?: string;

  @IsIn([
    'PADDY_PURCHASE',
    'CUSTOMER_MILLING_SERVICE',
    'INTER_MILL_TRANSFER',
    'FINISHED_GOODS_DISPATCH',
  ])
  transaction_type: string;

  @IsOptional()
  @IsString()
  transaction_ref?: string;

  @IsIn(['ELECTRONIC', 'MANUAL'])
  source_mode: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CaptureM14WeightDto {
  @IsNumber()
  @Min(0.01)
  weight_kg: number;

  @IsOptional()
  @IsBoolean()
  is_stable?: boolean;

  @IsOptional()
  @IsIn(['HARDWARE_FLAG', 'SOFTWARE_POLICY', 'MANUAL'])
  stability_source?: string;

  @IsOptional()
  @IsString()
  raw_reading_ref?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class OfflineSyncEventItemDto {
  @IsString()
  event_idempotency_key: string;

  @IsInt()
  @Min(1)
  local_sequence: number;

  @IsString()
  raw_payload: string;

  @IsOptional()
  @IsNumber()
  parsed_weight_kg?: number;

  @IsDateString()
  event_timestamp: string;
}

export class BatchOfflineSyncDto {
  @IsUUID()
  connector_id: string;

  @IsOptional()
  @IsUUID()
  device_id?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OfflineSyncEventItemDto)
  events: OfflineSyncEventItemDto[];
}

export class CreateM14CalibrationDto {
  @IsUUID()
  device_id: string;

  @IsString()
  certificate_no: string;

  @IsString()
  issuer: string;

  @IsDateString()
  calibration_date: string;

  @IsDateString()
  expiry_date: string;

  @IsIn(['PASS', 'FAIL', 'CONDITIONAL'])
  verification_result: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
