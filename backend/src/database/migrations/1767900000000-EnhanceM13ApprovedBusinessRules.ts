import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM13ApprovedBusinessRules1767900000000 implements MigrationInterface {
  name = 'EnhanceM13ApprovedBusinessRules1767900000000';

  private async addColumnIfMissing(
    queryRunner: QueryRunner,
    table: string,
    column: string,
    definition: string,
  ) {
    const rows = await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, column],
    );
    if (rows.length === 0) {
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.addColumnIfMissing(
      queryRunner,
      'paddy_purchases',
      'ownership_classification',
      "VARCHAR(40) NOT NULL DEFAULT 'COMPANY_PURCHASE'",
    );
    await this.addColumnIfMissing(
      queryRunner,
      'paddy_purchases',
      'estimated_field_qty_kg',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'paddy_purchases',
      'actual_field_weight_kg',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'paddy_purchases',
      'mill_accepted_qty_kg',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'paddy_purchases',
      'rejected_qty_kg',
      'DECIMAL(12,2) NOT NULL DEFAULT 0.00',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'paddy_purchases',
      'payment_arrangement',
      "VARCHAR(20) NOT NULL DEFAULT 'FULL'",
    );
    await this.addColumnIfMissing(
      queryRunner,
      'paddy_purchases',
      'discrepancy_hold',
      'TINYINT(1) NOT NULL DEFAULT 0',
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m13_weight_discrepancies (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        purchase_id CHAR(36) NOT NULL,
        farmer_id CHAR(36) NOT NULL,
        vehicle_id CHAR(36) NULL,
        driver_id CHAR(36) NULL,
        procurement_officer_id CHAR(36) NULL,
        field_weight_kg DECIMAL(12,2) NOT NULL,
        mill_net_weight_kg DECIMAL(12,2) NOT NULL,
        difference_kg DECIMAL(12,2) NOT NULL,
        difference_pct DECIMAL(7,2) NOT NULL,
        investigation_explanation TEXT NULL,
        evidence_note TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'OPEN_INVESTIGATION',
        m07_request_id CHAR(36) NULL,
        reviewed_by CHAR(36) NULL,
        reviewed_at TIMESTAMP NULL,
        decision_notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m13_disc_company (company_id, status),
        INDEX idx_m13_disc_purchase (purchase_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m13_payment_schedules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        purchase_id CHAR(36) NOT NULL,
        farmer_id CHAR(36) NOT NULL,
        arrangement_type VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
        installment_no INT NOT NULL,
        due_date DATE NOT NULL,
        scheduled_amount_lkr DECIMAL(14,2) NOT NULL,
        paid_amount_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
        rescheduled_by CHAR(36) NULL,
        rescheduled_reason TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m13_sched_purchase (company_id, purchase_id, due_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m13_farmer_advances (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        advance_code VARCHAR(50) NOT NULL,
        idempotency_key VARCHAR(120) NULL,
        farmer_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NULL,
        agreement_ref VARCHAR(80) NULL,
        requested_amount_lkr DECIMAL(14,2) NOT NULL,
        allocated_amount_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        unallocated_balance_lkr DECIMAL(14,2) NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        m07_request_id CHAR(36) NULL,
        requested_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        payment_ref VARCHAR(80) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m13_adv_code (company_id, advance_code),
        UNIQUE KEY uq_m13_adv_idem (company_id, idempotency_key),
        INDEX idx_m13_adv_farmer (company_id, farmer_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m13_advance_allocations (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        advance_id CHAR(36) NOT NULL,
        purchase_id CHAR(36) NOT NULL,
        allocated_amount_lkr DECIMAL(14,2) NOT NULL,
        allocated_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m13_adv_alloc (company_id, advance_id, purchase_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m13_customer_milling_receivings (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        service_job_no VARCHAR(50) NOT NULL,
        ownership_classification VARCHAR(40) NOT NULL DEFAULT 'CUSTOMER_OWNED_MILLING_SERVICE',
        customer_name VARCHAR(160) NOT NULL,
        customer_phone VARCHAR(32) NOT NULL,
        contract_ref VARCHAR(80) NOT NULL,
        variety_id CHAR(36) NOT NULL,
        vehicle_number VARCHAR(48) NULL,
        gross_weight_kg DECIMAL(12,2) NOT NULL,
        tare_weight_kg DECIMAL(12,2) NOT NULL,
        net_weight_kg DECIMAL(12,2) NOT NULL,
        accepted_qty_kg DECIMAL(12,2) NOT NULL,
        rejected_qty_kg DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        moisture_percent DECIMAL(5,2) NOT NULL DEFAULT 14.00,
        whole_rice_owner VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
        broken_rice_owner VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
        bran_owner VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
        husk_owner VARCHAR(20) NOT NULL DEFAULT 'MILL',
        milling_fee_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        customer_paddy_lot_id CHAR(36) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED',
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m13_cust_job (company_id, service_job_no),
        INDEX idx_m13_cust_mill (company_id, mill_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m13_customer_milling_receivings`);
    await queryRunner.query(`DROP TABLE IF EXISTS m13_advance_allocations`);
    await queryRunner.query(`DROP TABLE IF EXISTS m13_farmer_advances`);
    await queryRunner.query(`DROP TABLE IF EXISTS m13_payment_schedules`);
    await queryRunner.query(`DROP TABLE IF EXISTS m13_weight_discrepancies`);
  }
}
