import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM12VarietyPricingEngine1767800000000 implements MigrationInterface {
  name = 'EnhanceM12VarietyPricingEngine1767800000000';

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
    await this.addColumnIfMissing(queryRunner, 'paddy_varieties', 'local_name_sinhala', 'VARCHAR(150) NULL');
    await this.addColumnIfMissing(queryRunner, 'paddy_varieties', 'local_name_tamil', 'VARCHAR(150) NULL');
    await this.addColumnIfMissing(queryRunner, 'paddy_varieties', 'common_name', 'VARCHAR(150) NULL');
    await this.addColumnIfMissing(queryRunner, 'paddy_varieties', 'grain_characteristics', 'TEXT NULL');
    await this.addColumnIfMissing(queryRunner, 'paddy_varieties', 'default_rice_product_ref', 'VARCHAR(100) NULL');

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m12_quality_grades (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        grade_code VARCHAR(40) NOT NULL,
        grade_name VARCHAR(120) NOT NULL,
        applicable_variety_id CHAR(36) NULL,
        inspection_parameters_json JSON NULL,
        adjustment_method VARCHAR(20) NOT NULL DEFAULT 'NONE',
        adjustment_value DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        description TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m12_grade_code (company_id, grade_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m12_moisture_standards (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        standard_code VARCHAR(40) NOT NULL,
        variety_id CHAR(36) NULL,
        min_moisture_pct DECIMAL(5,2) NOT NULL,
        max_moisture_pct DECIMAL(5,2) NOT NULL,
        rejection_threshold_pct DECIMAL(5,2) NULL,
        adjustment_method VARCHAR(20) NOT NULL DEFAULT 'PERCENT_DEDUCTION',
        adjustment_value DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        allow_stacking TINYINT(1) NOT NULL DEFAULT 0,
        effective_from DATE NOT NULL,
        effective_to DATE NULL,
        approval_status VARCHAR(30) NOT NULL DEFAULT 'APPROVED',
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m12_moist_code (company_id, standard_code),
        INDEX idx_m12_moist_var (company_id, variety_id, min_moisture_pct, max_moisture_pct)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m12_location_price_rules (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        rule_code VARCHAR(40) NOT NULL,
        district VARCHAR(100) NOT NULL,
        divisional_area VARCHAR(100) NULL,
        collection_zone VARCHAR(100) NULL,
        mill_id CHAR(36) NULL,
        variety_id CHAR(36) NULL,
        priority_order INT NOT NULL DEFAULT 10,
        adjustment_method VARCHAR(20) NOT NULL DEFAULT 'FIXED_PREMIUM',
        adjustment_value DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        effective_from DATE NOT NULL,
        effective_to DATE NULL,
        approval_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        submitted_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m12_loc_code (company_id, rule_code),
        INDEX idx_m12_loc_lookup (company_id, district, approval_status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m12_farmer_price_agreements (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        agreement_code VARCHAR(40) NOT NULL,
        farmer_id CHAR(36) NOT NULL,
        farm_id CHAR(36) NULL,
        variety_id CHAR(36) NOT NULL,
        negotiated_rate_per_kg DECIMAL(12,2) NOT NULL,
        max_quantity_kg DECIMAL(14,2) NOT NULL,
        used_quantity_kg DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        override_general_pricing TINYINT(1) NOT NULL DEFAULT 0,
        effective_from DATE NOT NULL,
        effective_to DATE NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        requested_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m12_fagr_code (company_id, agreement_code),
        INDEX idx_m12_fagr_lookup (company_id, farmer_id, variety_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m12_price_history_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        target_type VARCHAR(40) NOT NULL,
        target_id CHAR(36) NOT NULL,
        variety_id CHAR(36) NULL,
        version_no INT NOT NULL DEFAULT 1,
        previous_price_lkr DECIMAL(12,2) NULL,
        new_price_lkr DECIMAL(12,2) NULL,
        effective_from DATE NULL,
        effective_to DATE NULL,
        action VARCHAR(40) NOT NULL,
        actor_user_id CHAR(36) NOT NULL,
        approval_ref VARCHAR(80) NULL,
        reason TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m12_hist_company (company_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m12_price_history_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m12_farmer_price_agreements`);
    await queryRunner.query(`DROP TABLE IF EXISTS m12_location_price_rules`);
    await queryRunner.query(`DROP TABLE IF EXISTS m12_moisture_standards`);
    await queryRunner.query(`DROP TABLE IF EXISTS m12_quality_grades`);
  }
}
