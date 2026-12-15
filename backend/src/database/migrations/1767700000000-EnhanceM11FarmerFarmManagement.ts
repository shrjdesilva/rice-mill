import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM11FarmerFarmManagement1767700000000 implements MigrationInterface {
  name = 'EnhanceM11FarmerFarmManagement1767700000000';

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
      'farmers',
      'farmer_classification',
      "VARCHAR(32) NOT NULL DEFAULT 'SMALLHOLDER'",
    );
    await this.addColumnIfMissing(
      queryRunner,
      'farmers',
      'verification_status',
      "VARCHAR(32) NOT NULL DEFAULT 'ACTIVE'",
    );
    await this.addColumnIfMissing(queryRunner, 'farmers', 'assigned_officer_id', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'farmers', 'verified_by', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'farmers', 'verified_at', 'TIMESTAMP NULL');
    await this.addColumnIfMissing(queryRunner, 'farmers', 'verification_notes', 'TEXT NULL');

    await this.addColumnIfMissing(
      queryRunner,
      'farms',
      'ownership_arrangement',
      "VARCHAR(32) NOT NULL DEFAULT 'OWNED'",
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m11_cultivation_seasons (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        season_code VARCHAR(40) NOT NULL,
        name VARCHAR(120) NOT NULL,
        season_type VARCHAR(20) NOT NULL DEFAULT 'MAHA',
        season_year INT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m11_season_code (company_id, season_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m11_cultivation_records (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        cultivation_code VARCHAR(50) NOT NULL,
        farmer_id CHAR(36) NOT NULL,
        farm_id CHAR(36) NOT NULL,
        season_id CHAR(36) NOT NULL,
        paddy_variety VARCHAR(100) NOT NULL,
        cultivated_extent DECIMAL(10,2) NOT NULL DEFAULT 0.00,
        extent_unit VARCHAR(20) NOT NULL DEFAULT 'ACRES',
        planting_date DATE NULL,
        expected_harvest_date DATE NULL,
        expected_quantity_kg DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        actual_harvest_kg DECIMAL(14,2) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
        notes TEXT NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m11_cult_code (company_id, cultivation_code),
        UNIQUE KEY uq_m11_cult_farm_var (company_id, farm_id, season_id, paddy_variety),
        INDEX idx_m11_cult_farmer (company_id, farmer_id, season_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m11_farmer_documents (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        farmer_id CHAR(36) NOT NULL,
        farm_id CHAR(36) NULL,
        document_category VARCHAR(50) NOT NULL,
        title VARCHAR(160) NOT NULL,
        file_ref VARCHAR(255) NOT NULL,
        version_no INT NOT NULL DEFAULT 1,
        issue_date DATE NULL,
        expiry_date DATE NULL,
        verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        verified_by CHAR(36) NULL,
        is_sensitive TINYINT(1) NOT NULL DEFAULT 0,
        uploaded_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m11_doc_farmer (company_id, farmer_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m11_farmer_agreements (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        agreement_code VARCHAR(50) NOT NULL,
        farmer_id CHAR(36) NOT NULL,
        agreement_type VARCHAR(50) NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        terms_summary TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
        approved_by CHAR(36) NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m11_agr_code (company_id, agreement_code),
        INDEX idx_m11_agr_farmer (company_id, farmer_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m11_farmer_verification_logs (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        farmer_id CHAR(36) NOT NULL,
        action VARCHAR(40) NOT NULL,
        previous_status VARCHAR(30) NOT NULL,
        new_status VARCHAR(30) NOT NULL,
        actor_user_id CHAR(36) NOT NULL,
        reason TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m11_ver_farmer (company_id, farmer_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m11_farmer_verification_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS m11_farmer_agreements`);
    await queryRunner.query(`DROP TABLE IF EXISTS m11_farmer_documents`);
    await queryRunner.query(`DROP TABLE IF EXISTS m11_cultivation_records`);
    await queryRunner.query(`DROP TABLE IF EXISTS m11_cultivation_seasons`);
  }
}
