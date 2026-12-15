import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m09_config_definitions')
export class M09ConfigDefinitionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 100 })
  config_key: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'M09' })
  module_code: string;

  @Column({ type: 'varchar', length: 20, default: 'STRING' })
  value_type: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'json' })
  default_value_json: any;

  @Column({ type: 'json' })
  permitted_scopes_json: string[];

  @Column({ type: 'boolean', default: false })
  centrally_enforced: boolean;

  @Column({ type: 'boolean', default: true })
  requires_approval: boolean;

  @Column({ type: 'varchar', length: 20, default: 'INTERNAL' })
  sensitivity: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m09_config_versions')
export class M09ConfigVersionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 100 })
  config_key: string;

  @Column({ type: 'varchar', length: 20, default: 'COMPANY' })
  scope_type: string;

  @Column({ type: 'varchar', length: 64, default: 'COMPANY' })
  scope_id: string;

  @Column({ type: 'int', default: 1 })
  version_no: number;

  @Column({ type: 'json', nullable: true })
  previous_value_json: any;

  @Column({ type: 'json' })
  new_value_json: any;

  @Column({ type: 'varchar', length: 30, default: 'SUBMITTED' })
  status: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  effective_from: Date;

  @Column({ type: 'timestamp', nullable: true })
  effective_until: Date | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m09_document_numbering_rules')
export class M09DocumentNumberingRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  document_type: string;

  @Column({ type: 'varchar', length: 20 })
  prefix: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  suffix: string | null;

  @Column({ type: 'boolean', default: true })
  include_mill_code: boolean;

  @Column({ type: 'boolean', default: true })
  include_year: boolean;

  @Column({ type: 'int', default: 6 })
  min_digits: number;

  @Column({ type: 'bigint', default: 0 })
  current_seq: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'uuid' })
  updated_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

@Entity('m09_uom_definitions')
export class M09UomDefinitionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 20 })
  uom_code: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  uom_class: string;

  @Column({ type: 'boolean', default: false })
  is_base_unit: boolean;

  @Column({ type: 'decimal', precision: 18, scale: 6, default: 1 })
  conversion_to_base: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m09_integration_configs')
export class M09IntegrationConfigEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  integration_code: string;

  @Column({ type: 'varchar', length: 140 })
  name: string;

  @Column({ type: 'varchar', length: 40 })
  integration_type: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PRODUCTION' })
  environment: string;

  @Column({ type: 'varchar', length: 255 })
  endpoint_or_port: string;

  @Column({ type: 'json', nullable: true })
  config_json: Record<string, any> | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  credential_ref: string | null;

  @Column({ type: 'varchar', length: 20, default: 'INACTIVE' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  last_tested_at: Date | null;

  @Column({ type: 'text', nullable: true })
  last_error: string | null;

  @Column({ type: 'uuid' })
  updated_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

@Entity('m09_notification_rules')
export class M09NotificationRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  rule_code: string;

  @Column({ type: 'varchar', length: 80 })
  event_name: string;

  @Column({ type: 'varchar', length: 20, default: 'IN_APP' })
  channel: string;

  @Column({ type: 'varchar', length: 80 })
  recipient_role: string;

  @Column({ type: 'varchar', length: 20, default: 'NORMAL' })
  priority: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m09_config_backups')
export class M09ConfigBackupEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  backup_code: string;

  @Column({ type: 'varchar', length: 120, default: 'COMPANY_ALL' })
  scope_label: string;

  @Column({ type: 'json' })
  snapshot_json: Record<string, any>;

  @Column({ type: 'varchar', length: 64 })
  checksum_sha256: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
