import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m14_windows_connectors')
export class M14WindowsConnectorEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  connector_code: string;

  @Column({ type: 'varchar', length: 120 })
  host_name: string;

  @Column({ type: 'varchar', length: 32, default: 'COM1' })
  com_port: string;

  @Column({ type: 'int', default: 9600 })
  baud_rate: number;

  @Column({ type: 'int', default: 8 })
  data_bits: number;

  @Column({ type: 'varchar', length: 16, default: 'NONE' })
  parity: string;

  @Column({ type: 'int', default: 1 })
  stop_bits: number;

  @Column({ type: 'varchar', length: 16, default: 'NONE' })
  flow_control: string;

  @Column({ type: 'varchar', length: 64 })
  api_token_hash: string;

  @Column({ type: 'varchar', length: 40, default: 'UNVERIFIED_DIAGNOSTIC_V1' })
  protocol_parser_version: string;

  @Column({ type: 'varchar', length: 30, default: 'REGISTERED' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  last_heartbeat_at: Date | null;

  @Column({ type: 'text', nullable: true })
  last_error: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m14_raw_diagnostics')
export class M14RawDiagnosticEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid', nullable: true })
  device_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  connector_id: string | null;

  @Column({ type: 'varchar', length: 40, default: 'DIAGNOSTIC' })
  sample_label: string;

  @Column({ type: 'text', nullable: true })
  raw_text: string | null;

  @Column({ type: 'text' })
  raw_hex: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  parsed_weight_kg: string | null;

  @Column({ type: 'varchar', length: 10, default: 'kg' })
  unit: string;

  @Column({ type: 'varchar', length: 40, default: 'UNVERIFIED_DIAGNOSTIC_V1' })
  parser_version: string;

  @Column({ type: 'boolean', default: false })
  is_verified_protocol: boolean;

  @Column({ type: 'uuid' })
  captured_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  captured_at: Date;
}

@Entity('m14_weighing_sessions')
export class M14WeighingSessionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  session_number: string;

  @Column({ type: 'uuid', nullable: true })
  device_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  connector_id: string | null;

  @Column({ type: 'uuid' })
  operator_user_id: string;

  @Column({ type: 'varchar', length: 48 })
  vehicle_number: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  driver_name: string | null;

  @Column({ type: 'varchar', length: 40, default: 'PADDY_PURCHASE' })
  transaction_type: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  transaction_ref: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  gross_weight_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  tare_weight_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  net_weight_kg: string | null;

  @Column({ type: 'varchar', length: 20, default: 'ELECTRONIC' })
  source_mode: string;

  @Column({ type: 'varchar', length: 30, default: 'SOFTWARE_POLICY' })
  stability_source: string;

  @Column({ type: 'boolean', default: false })
  is_stable: boolean;

  @Column({ type: 'text', nullable: true })
  raw_reading_ref: string | null;

  @Column({ type: 'varchar', length: 30, default: 'WAITING_GROSS' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  ticket_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  reweigh_of_session_id: string | null;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  started_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date | null;
}

@Entity('m14_calibration_records')
export class M14CalibrationRecordEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  device_id: string;

  @Column({ type: 'varchar', length: 80 })
  certificate_no: string;

  @Column({ type: 'varchar', length: 140 })
  issuer: string;

  @Column({ type: 'date' })
  calibration_date: string;

  @Column({ type: 'date' })
  expiry_date: string;

  @Column({ type: 'varchar', length: 30, default: 'PASS' })
  verification_result: string;

  @Column({ type: 'varchar', length: 20, default: 'VALID' })
  status: string;

  @Column({ type: 'uuid' })
  reviewed_by: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m14_offline_sync_events')
export class M14OfflineSyncEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  connector_id: string;

  @Column({ type: 'uuid', nullable: true })
  device_id: string | null;

  @Column({ type: 'varchar', length: 120 })
  event_idempotency_key: string;

  @Column({ type: 'bigint', default: 1 })
  local_sequence: string;

  @Column({ type: 'text' })
  raw_payload: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  parsed_weight_kg: string | null;

  @Column({ type: 'timestamp' })
  event_timestamp: Date;

  @Column({ type: 'varchar', length: 20, default: 'SYNCED' })
  sync_status: string;

  @Column({ type: 'int', default: 0 })
  retry_count: number;

  @Column({ type: 'text', nullable: true })
  last_error: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  synced_at: Date;
}

@Entity('m14_ticket_print_logs')
export class M14TicketPrintLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  ticket_id: string;

  @Column({ type: 'varchar', length: 20, default: 'REPRINT' })
  print_type: string;

  @Column({ type: 'uuid' })
  printed_by: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  printed_at: Date;
}
