import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM09EnterpriseConfig1767500000000 implements MigrationInterface {
  name = 'EnhanceM09EnterpriseConfig1767500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m09_config_definitions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        config_key VARCHAR(100) NOT NULL,
        category VARCHAR(50) NOT NULL,
        module_code VARCHAR(20) NOT NULL DEFAULT 'M09',
        value_type VARCHAR(20) NOT NULL DEFAULT 'STRING',
        description TEXT NOT NULL,
        default_value_json JSON NOT NULL,
        permitted_scopes_json JSON NOT NULL,
        centrally_enforced TINYINT(1) NOT NULL DEFAULT 0,
        requires_approval TINYINT(1) NOT NULL DEFAULT 1,
        sensitivity VARCHAR(20) NOT NULL DEFAULT 'INTERNAL',
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m09_def_key (company_id, config_key),
        INDEX idx_m09_def_cat (company_id, category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m09_config_versions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        config_key VARCHAR(100) NOT NULL,
        scope_type VARCHAR(20) NOT NULL DEFAULT 'COMPANY',
        scope_id VARCHAR(64) NOT NULL DEFAULT 'COMPANY',
        version_no INT NOT NULL DEFAULT 1,
        previous_value_json JSON NULL,
        new_value_json JSON NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',
        effective_from TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        effective_until TIMESTAMP NULL,
        reason TEXT NOT NULL,
        created_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m09_ver_lookup (company_id, config_key, scope_type, scope_id, status),
        INDEX idx_m09_ver_status (company_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m09_document_numbering_rules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        document_type VARCHAR(50) NOT NULL,
        prefix VARCHAR(20) NOT NULL,
        suffix VARCHAR(20) NULL,
        include_mill_code TINYINT(1) NOT NULL DEFAULT 1,
        include_year TINYINT(1) NOT NULL DEFAULT 1,
        min_digits INT NOT NULL DEFAULT 6,
        current_seq BIGINT NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        updated_by CHAR(36) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m09_num_doc (company_id, document_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m09_uom_definitions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        uom_code VARCHAR(20) NOT NULL,
        name VARCHAR(80) NOT NULL,
        uom_class VARCHAR(20) NOT NULL,
        is_base_unit TINYINT(1) NOT NULL DEFAULT 0,
        conversion_to_base DECIMAL(18,6) NOT NULL DEFAULT 1.000000,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m09_uom_code (company_id, uom_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m09_integration_configs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        integration_code VARCHAR(50) NOT NULL,
        name VARCHAR(140) NOT NULL,
        integration_type VARCHAR(40) NOT NULL,
        mill_id CHAR(36) NULL,
        environment VARCHAR(20) NOT NULL DEFAULT 'PRODUCTION',
        endpoint_or_port VARCHAR(255) NOT NULL,
        config_json JSON NULL,
        credential_ref VARCHAR(120) NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'INACTIVE',
        last_tested_at TIMESTAMP NULL,
        last_error TEXT NULL,
        updated_by CHAR(36) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m09_int_code (company_id, integration_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m09_notification_rules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        rule_code VARCHAR(50) NOT NULL,
        event_name VARCHAR(80) NOT NULL,
        channel VARCHAR(20) NOT NULL DEFAULT 'IN_APP',
        recipient_role VARCHAR(80) NOT NULL,
        priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m09_notif_code (company_id, rule_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m09_config_backups (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        backup_code VARCHAR(50) NOT NULL,
        scope_label VARCHAR(120) NOT NULL DEFAULT 'COMPANY_ALL',
        snapshot_json JSON NOT NULL,
        checksum_sha256 VARCHAR(64) NOT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m09_bkp_code (company_id, backup_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m09_config_backups`);
    await queryRunner.query(`DROP TABLE IF EXISTS m09_notification_rules`);
    await queryRunner.query(`DROP TABLE IF EXISTS m09_integration_configs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m09_uom_definitions`);
    await queryRunner.query(`DROP TABLE IF EXISTS m09_document_numbering_rules`);
    await queryRunner.query(`DROP TABLE IF EXISTS m09_config_versions`);
    await queryRunner.query(`DROP TABLE IF EXISTS m09_config_definitions`);
  }
}
