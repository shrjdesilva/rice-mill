import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM08AuditSecurity1767400000000 implements MigrationInterface {
  name = 'EnhanceM08AuditSecurity1767400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m08_security_events (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        event_code VARCHAR(50) NOT NULL,
        category VARCHAR(40) NOT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'LOW',
        outcome VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
        source_channel VARCHAR(30) NOT NULL DEFAULT 'WEB',
        actor_user_id CHAR(36) NULL,
        module_code VARCHAR(20) NOT NULL DEFAULT 'M08',
        entity_type VARCHAR(80) NOT NULL,
        entity_id VARCHAR(80) NOT NULL,
        previous_values_json JSON NULL,
        new_values_json JSON NULL,
        approval_ref VARCHAR(80) NULL,
        source_ip VARCHAR(64) NULL,
        is_suspicious TINYINT(1) NOT NULL DEFAULT 0,
        prev_hash VARCHAR(64) NOT NULL DEFAULT 'GENESIS',
        hash_chain VARCHAR(64) NOT NULL,
        summary TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m08_evt_company (company_id, created_at),
        INDEX idx_m08_evt_cat (company_id, category, severity),
        INDEX idx_m08_evt_susp (company_id, is_suspicious)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m08_security_alert_rules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        rule_code VARCHAR(50) NOT NULL,
        name VARCHAR(160) NOT NULL,
        category VARCHAR(40) NOT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'HIGH',
        threshold_count INT NOT NULL DEFAULT 3,
        window_minutes INT NOT NULL DEFAULT 15,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        description TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m08_rule_code (company_id, rule_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m08_security_incidents (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        incident_no VARCHAR(50) NOT NULL,
        title VARCHAR(180) NOT NULL,
        category VARCHAR(40) NOT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'HIGH',
        status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
        assigned_to_user_id CHAR(36) NULL,
        related_event_id CHAR(36) NULL,
        summary TEXT NOT NULL,
        investigation_notes TEXT NULL,
        resolution_notes TEXT NULL,
        reported_by CHAR(36) NOT NULL,
        resolved_by CHAR(36) NULL,
        resolved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m08_inc_no (company_id, incident_no),
        INDEX idx_m08_inc_status (company_id, status, severity)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m08_device_security_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        device_type VARCHAR(40) NOT NULL,
        device_identifier VARCHAR(100) NOT NULL,
        mill_id CHAR(36) NULL,
        event_type VARCHAR(40) NOT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
        payload_summary TEXT NOT NULL,
        recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m08_dev_company (company_id, recorded_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m08_data_export_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        exported_by_user_id CHAR(36) NOT NULL,
        export_type VARCHAR(50) NOT NULL,
        format VARCHAR(16) NOT NULL DEFAULT 'JSON',
        record_count INT NOT NULL DEFAULT 0,
        filter_summary TEXT NULL,
        reason TEXT NOT NULL,
        checksum_sha256 VARCHAR(64) NOT NULL,
        exported_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m08_exp_company (company_id, exported_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m08_retention_policies (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        policy_code VARCHAR(50) NOT NULL,
        log_category VARCHAR(50) NOT NULL,
        retention_days INT NOT NULL DEFAULT 1825,
        archive_enabled TINYINT(1) NOT NULL DEFAULT 1,
        immutable_lock TINYINT(1) NOT NULL DEFAULT 1,
        updated_by CHAR(36) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m08_ret_code (company_id, policy_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m08_retention_policies`);
    await queryRunner.query(`DROP TABLE IF EXISTS m08_data_export_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m08_device_security_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m08_security_incidents`);
    await queryRunner.query(`DROP TABLE IF EXISTS m08_security_alert_rules`);
    await queryRunner.query(`DROP TABLE IF EXISTS m08_security_events`);
  }
}
