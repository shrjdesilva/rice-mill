import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM14WeighbridgeHardware1768000000000 implements MigrationInterface {
  name = 'EnhanceM14WeighbridgeHardware1768000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m14_windows_connectors (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        connector_code VARCHAR(40) NOT NULL,
        host_name VARCHAR(120) NOT NULL,
        com_port VARCHAR(32) NOT NULL DEFAULT 'COM1',
        baud_rate INT NOT NULL DEFAULT 9600,
        data_bits INT NOT NULL DEFAULT 8,
        parity VARCHAR(16) NOT NULL DEFAULT 'NONE',
        stop_bits INT NOT NULL DEFAULT 1,
        flow_control VARCHAR(16) NOT NULL DEFAULT 'NONE',
        api_token_hash VARCHAR(64) NOT NULL,
        protocol_parser_version VARCHAR(40) NOT NULL DEFAULT 'UNVERIFIED_DIAGNOSTIC_V1',
        status VARCHAR(30) NOT NULL DEFAULT 'REGISTERED',
        last_heartbeat_at TIMESTAMP NULL,
        last_error TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m14_conn_code (company_id, connector_code),
        INDEX idx_m14_conn_mill (company_id, mill_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m14_raw_diagnostics (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        device_id CHAR(36) NULL,
        connector_id CHAR(36) NULL,
        sample_label VARCHAR(40) NOT NULL DEFAULT 'DIAGNOSTIC',
        raw_text TEXT NULL,
        raw_hex TEXT NOT NULL,
        parsed_weight_kg DECIMAL(12,2) NULL,
        unit VARCHAR(10) NOT NULL DEFAULT 'kg',
        parser_version VARCHAR(40) NOT NULL DEFAULT 'UNVERIFIED_DIAGNOSTIC_V1',
        is_verified_protocol TINYINT(1) NOT NULL DEFAULT 0,
        captured_by CHAR(36) NOT NULL,
        captured_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m14_diag_company (company_id, captured_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m14_weighing_sessions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        session_number VARCHAR(40) NOT NULL,
        device_id CHAR(36) NULL,
        connector_id CHAR(36) NULL,
        operator_user_id CHAR(36) NOT NULL,
        vehicle_number VARCHAR(48) NOT NULL,
        driver_name VARCHAR(120) NULL,
        transaction_type VARCHAR(40) NOT NULL DEFAULT 'PADDY_PURCHASE',
        transaction_ref VARCHAR(80) NULL,
        gross_weight_kg DECIMAL(12,2) NULL,
        tare_weight_kg DECIMAL(12,2) NULL,
        net_weight_kg DECIMAL(12,2) NULL,
        source_mode VARCHAR(20) NOT NULL DEFAULT 'ELECTRONIC',
        stability_source VARCHAR(30) NOT NULL DEFAULT 'SOFTWARE_POLICY',
        is_stable TINYINT(1) NOT NULL DEFAULT 0,
        raw_reading_ref TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'WAITING_GROSS',
        ticket_id CHAR(36) NULL,
        reweigh_of_session_id CHAR(36) NULL,
        reason TEXT NULL,
        started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP NULL,
        UNIQUE KEY uq_m14_sess_no (company_id, session_number),
        INDEX idx_m14_sess_status (company_id, mill_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m14_calibration_records (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        device_id CHAR(36) NOT NULL,
        certificate_no VARCHAR(80) NOT NULL,
        issuer VARCHAR(140) NOT NULL,
        calibration_date DATE NOT NULL,
        expiry_date DATE NOT NULL,
        verification_result VARCHAR(30) NOT NULL DEFAULT 'PASS',
        status VARCHAR(20) NOT NULL DEFAULT 'VALID',
        reviewed_by CHAR(36) NOT NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m14_cal_cert (company_id, certificate_no),
        INDEX idx_m14_cal_dev (company_id, device_id, expiry_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m14_offline_sync_events (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        connector_id CHAR(36) NOT NULL,
        device_id CHAR(36) NULL,
        event_idempotency_key VARCHAR(120) NOT NULL,
        local_sequence BIGINT NOT NULL DEFAULT 1,
        raw_payload TEXT NOT NULL,
        parsed_weight_kg DECIMAL(12,2) NULL,
        event_timestamp TIMESTAMP NOT NULL,
        sync_status VARCHAR(20) NOT NULL DEFAULT 'SYNCED',
        retry_count INT NOT NULL DEFAULT 0,
        last_error TEXT NULL,
        synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m14_sync_idem (company_id, event_idempotency_key),
        INDEX idx_m14_sync_conn (company_id, connector_id, synced_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m14_ticket_print_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        ticket_id CHAR(36) NOT NULL,
        print_type VARCHAR(20) NOT NULL DEFAULT 'REPRINT',
        printed_by CHAR(36) NOT NULL,
        reason TEXT NULL,
        printed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m14_print_tkt (company_id, ticket_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m14_ticket_print_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m14_offline_sync_events`);
    await queryRunner.query(`DROP TABLE IF EXISTS m14_calibration_records`);
    await queryRunner.query(`DROP TABLE IF EXISTS m14_weighing_sessions`);
    await queryRunner.query(`DROP TABLE IF EXISTS m14_raw_diagnostics`);
    await queryRunner.query(`DROP TABLE IF EXISTS m14_windows_connectors`);
  }
}
