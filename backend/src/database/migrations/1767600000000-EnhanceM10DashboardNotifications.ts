import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM10DashboardNotifications1767600000000 implements MigrationInterface {
  name = 'EnhanceM10DashboardNotifications1767600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m10_notifications (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        notification_no VARCHAR(50) NOT NULL,
        idempotency_key VARCHAR(120) NULL,
        recipient_user_id CHAR(36) NOT NULL,
        category VARCHAR(40) NOT NULL,
        priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
        channel VARCHAR(20) NOT NULL DEFAULT 'IN_APP',
        title VARCHAR(180) NOT NULL,
        message TEXT NOT NULL,
        source_module VARCHAR(20) NOT NULL DEFAULT 'M10',
        action_link VARCHAR(255) NULL,
        delivery_status VARCHAR(20) NOT NULL DEFAULT 'SENT',
        retry_count INT NOT NULL DEFAULT 0,
        failure_reason TEXT NULL,
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        read_at TIMESTAMP NULL,
        is_acknowledged TINYINT(1) NOT NULL DEFAULT 0,
        acknowledged_at TIMESTAMP NULL,
        escalation_level INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m10_notif_idem (company_id, idempotency_key),
        INDEX idx_m10_notif_rec (company_id, recipient_user_id, is_read, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m10_notification_rules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        rule_code VARCHAR(50) NOT NULL,
        name VARCHAR(160) NOT NULL,
        trigger_module VARCHAR(20) NOT NULL,
        trigger_event VARCHAR(80) NOT NULL,
        category VARCHAR(40) NOT NULL,
        priority VARCHAR(20) NOT NULL DEFAULT 'HIGH',
        channel VARCHAR(20) NOT NULL DEFAULT 'IN_APP',
        recipient_role VARCHAR(80) NOT NULL,
        threshold_value VARCHAR(80) NULL,
        escalation_minutes INT NOT NULL DEFAULT 60,
        escalation_role VARCHAR(80) NULL,
        max_escalations INT NOT NULL DEFAULT 3,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m10_rule_code (company_id, rule_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m10_user_notification_prefs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
        in_app_enabled TINYINT(1) NOT NULL DEFAULT 1,
        email_enabled TINYINT(1) NOT NULL DEFAULT 1,
        push_enabled TINYINT(1) NOT NULL DEFAULT 1,
        daily_summary_enabled TINYINT(1) NOT NULL DEFAULT 1,
        quiet_hours_start VARCHAR(10) NULL,
        quiet_hours_end VARCHAR(10) NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m10_pref_user (company_id, user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m10_dashboard_layouts (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        dashboard_key VARCHAR(50) NOT NULL,
        name VARCHAR(120) NOT NULL,
        widgets_json JSON NOT NULL,
        default_mill_id CHAR(36) NULL,
        refresh_seconds INT NOT NULL DEFAULT 60,
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m10_layout_key (company_id, user_id, dashboard_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m10_scheduled_reports (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        schedule_code VARCHAR(50) NOT NULL,
        name VARCHAR(160) NOT NULL,
        frequency VARCHAR(20) NOT NULL DEFAULT 'DAILY',
        timezone VARCHAR(40) NOT NULL DEFAULT 'Asia/Colombo',
        report_scope VARCHAR(40) NOT NULL DEFAULT 'COMPANY_WIDE',
        recipient_roles_json JSON NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        last_run_at TIMESTAMP NULL,
        last_run_status VARCHAR(30) NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m10_sched_code (company_id, schedule_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m10_scheduled_reports`);
    await queryRunner.query(`DROP TABLE IF EXISTS m10_dashboard_layouts`);
    await queryRunner.query(`DROP TABLE IF EXISTS m10_user_notification_prefs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m10_notification_rules`);
    await queryRunner.query(`DROP TABLE IF EXISTS m10_notifications`);
  }
}
