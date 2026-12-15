import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m10_notifications')
export class M10NotificationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  notification_no: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  idempotency_key: string | null;

  @Column({ type: 'uuid' })
  recipient_user_id: string;

  @Column({ type: 'varchar', length: 40 })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'NORMAL' })
  priority: string;

  @Column({ type: 'varchar', length: 20, default: 'IN_APP' })
  channel: string;

  @Column({ type: 'varchar', length: 180 })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'varchar', length: 20, default: 'M10' })
  source_module: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  action_link: string | null;

  @Column({ type: 'varchar', length: 20, default: 'SENT' })
  delivery_status: string;

  @Column({ type: 'int', default: 0 })
  retry_count: number;

  @Column({ type: 'text', nullable: true })
  failure_reason: string | null;

  @Column({ type: 'boolean', default: false })
  is_read: boolean;

  @Column({ type: 'timestamp', nullable: true })
  read_at: Date | null;

  @Column({ type: 'boolean', default: false })
  is_acknowledged: boolean;

  @Column({ type: 'timestamp', nullable: true })
  acknowledged_at: Date | null;

  @Column({ type: 'int', default: 0 })
  escalation_level: number;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m10_notification_rules')
export class M10NotificationRuleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  rule_code: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 20 })
  trigger_module: string;

  @Column({ type: 'varchar', length: 80 })
  trigger_event: string;

  @Column({ type: 'varchar', length: 40 })
  category: string;

  @Column({ type: 'varchar', length: 20, default: 'HIGH' })
  priority: string;

  @Column({ type: 'varchar', length: 20, default: 'IN_APP' })
  channel: string;

  @Column({ type: 'varchar', length: 80 })
  recipient_role: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  threshold_value: string | null;

  @Column({ type: 'int', default: 60 })
  escalation_minutes: number;

  @Column({ type: 'varchar', length: 80, nullable: true })
  escalation_role: string | null;

  @Column({ type: 'int', default: 3 })
  max_escalations: number;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m10_user_notification_prefs')
export class M10UserNotificationPrefEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'varchar', length: 10, default: 'en' })
  preferred_language: string;

  @Column({ type: 'boolean', default: true })
  in_app_enabled: boolean;

  @Column({ type: 'boolean', default: true })
  email_enabled: boolean;

  @Column({ type: 'boolean', default: true })
  push_enabled: boolean;

  @Column({ type: 'boolean', default: true })
  daily_summary_enabled: boolean;

  @Column({ type: 'varchar', length: 10, nullable: true })
  quiet_hours_start: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  quiet_hours_end: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

@Entity('m10_dashboard_layouts')
export class M10DashboardLayoutEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  user_id: string;

  @Column({ type: 'varchar', length: 50 })
  dashboard_key: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'json' })
  widgets_json: string[];

  @Column({ type: 'uuid', nullable: true })
  default_mill_id: string | null;

  @Column({ type: 'int', default: 60 })
  refresh_seconds: number;

  @Column({ type: 'boolean', default: false })
  is_default: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

@Entity('m10_scheduled_reports')
export class M10ScheduledReportEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  schedule_code: string;

  @Column({ type: 'varchar', length: 160 })
  name: string;

  @Column({ type: 'varchar', length: 20, default: 'DAILY' })
  frequency: string;

  @Column({ type: 'varchar', length: 40, default: 'Asia/Colombo' })
  timezone: string;

  @Column({ type: 'varchar', length: 40, default: 'COMPANY_WIDE' })
  report_scope: string;

  @Column({ type: 'json' })
  recipient_roles_json: string[];

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  last_run_at: Date | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  last_run_status: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
