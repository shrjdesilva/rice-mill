import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m08_security_events')
export class M08SecurityEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  event_code: string;

  @Column({ type: 'varchar', length: 40 })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'LOW' })
  severity: string;

  @Column({ type: 'varchar', length: 20, default: 'SUCCESS' })
  outcome: string;

  @Column({ type: 'varchar', length: 30, default: 'WEB' })
  source_channel: string;

  @Column({ type: 'uuid', nullable: true })
  actor_user_id: string | null;

  @Column({ type: 'varchar', length: 20, default: 'M08' })
  module_code: string;

  @Column({ type: 'varchar', length: 80 })
  entity_type: string;

  @Column({ type: 'varchar', length: 80 })
  entity_id: string;

  @Column({ type: 'json', nullable: true })
  previous_values_json: Record<string, any> | null;

  @Column({ type: 'json', nullable: true })
  new_values_json: Record<string, any> | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  approval_ref: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  source_ip: string | null;

  @Column({ type: 'boolean', default: false })
  is_suspicious: boolean;

  @Column({ type: 'varchar', length: 64, default: 'GENESIS' })
  prev_hash: string;

  @Column({ type: 'varchar', length: 64 })
  hash_chain: string;

  @Column({ type: 'text' })
  summary: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m08_security_alert_rules')
export class M08SecurityAlertRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  rule_code: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'HIGH' })
  severity: string;

  @Column({ type: 'int', default: 3 })
  threshold_count: number;

  @Column({ type: 'int', default: 15 })
  window_minutes: number;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m08_security_incidents')
export class M08SecurityIncidentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  incident_no: string;

  @Column({ type: 'varchar', length: 180 })
  title: string;

  @Column({ type: 'varchar', length: 40 })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'HIGH' })
  severity: string;

  @Column({ type: 'varchar', length: 30, default: 'OPEN' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  assigned_to_user_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  related_event_id: string | null;

  @Column({ type: 'text' })
  summary: string;

  @Column({ type: 'text', nullable: true })
  investigation_notes: string | null;

  @Column({ type: 'text', nullable: true })
  resolution_notes: string | null;

  @Column({ type: 'uuid' })
  reported_by: string;

  @Column({ type: 'uuid', nullable: true })
  resolved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  resolved_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m08_device_security_logs')
export class M08DeviceSecurityLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  device_type: string;

  @Column({ type: 'varchar', length: 100 })
  device_identifier: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 40 })
  event_type: string;

  @Column({ type: 'varchar', length: 20, default: 'MEDIUM' })
  severity: string;

  @Column({ type: 'text' })
  payload_summary: string;

  @CreateDateColumn({ type: 'timestamp' })
  recorded_at: Date;
}

@Entity('m08_data_export_logs')
export class M08DataExportLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  exported_by_user_id: string;

  @Column({ type: 'varchar', length: 50 })
  export_type: string;

  @Column({ type: 'varchar', length: 16, default: 'JSON' })
  format: string;

  @Column({ type: 'int', default: 0 })
  record_count: number;

  @Column({ type: 'text', nullable: true })
  filter_summary: string | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'varchar', length: 64 })
  checksum_sha256: string;

  @CreateDateColumn({ type: 'timestamp' })
  exported_at: Date;
}

@Entity('m08_retention_policies')
export class M08RetentionPolicyEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  policy_code: string;

  @Column({ type: 'varchar', length: 50 })
  log_category: string;

  @Column({ type: 'int', default: 1825 })
  retention_days: number;

  @Column({ type: 'boolean', default: true })
  archive_enabled: boolean;

  @Column({ type: 'boolean', default: true })
  immutable_lock: boolean;

  @Column({ type: 'uuid' })
  updated_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
