import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM01CompanyManagement1766700000000 implements MigrationInterface {
  name = 'EnhanceM01CompanyManagement1766700000000';

  private async addColumnIfMissing(
    queryRunner: QueryRunner,
    table: string,
    column: string,
    definition: string,
  ): Promise<void> {
    const rows = await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [table, column],
    );
    if (!rows || rows.length === 0) {
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Additive columns on existing companies table (preserves all existing records)
    await this.addColumnIfMissing(queryRunner, 'companies', 'company_code', 'VARCHAR(32) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'legal_name', 'VARCHAR(255) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'trading_name', 'VARCHAR(255) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'company_type', "VARCHAR(50) NOT NULL DEFAULT 'PVT_LTD'");
    await this.addColumnIfMissing(queryRunner, 'companies', 'registration_date', 'DATE NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'country', "VARCHAR(80) NOT NULL DEFAULT 'Sri Lanka'");
    await this.addColumnIfMissing(queryRunner, 'companies', 'industry', "VARCHAR(120) NOT NULL DEFAULT 'Rice Milling & Grain Processing'");
    await this.addColumnIfMissing(queryRunner, 'companies', 'main_business_activity', 'VARCHAR(200) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'website', 'VARCHAR(200) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'tin_number', 'VARCHAR(60) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'vat_number', 'VARCHAR(60) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'svat_number', 'VARCHAR(60) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'submitted_by', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'approved_by', 'CHAR(36) NULL');
    await this.addColumnIfMissing(queryRunner, 'companies', 'approved_at', 'TIMESTAMP NULL');

    // Backfill company_code and legal_name for any pre-existing companies
    await queryRunner.query(`
      UPDATE companies
      SET legal_name = COALESCE(legal_name, name),
          company_code = COALESCE(company_code, CONCAT('CMP-', UPPER(LEFT(REPLACE(id, '-', ''), 6))))
      WHERE legal_name IS NULL OR company_code IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_legal_details (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        jurisdiction VARCHAR(100) NOT NULL DEFAULT 'Sri Lanka',
        registrar_name VARCHAR(150) NULL,
        incorporation_certificate_no VARCHAR(80) NULL,
        authorized_capital_lkr DECIMAL(16,2) NULL,
        issued_capital_lkr DECIMAL(16,2) NULL,
        company_secretary VARCHAR(150) NULL,
        legal_notes TEXT NULL,
        updated_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_company_legal_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_addresses (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        address_type VARCHAR(40) NOT NULL DEFAULT 'REGISTERED',
        address_line_1 VARCHAR(200) NOT NULL,
        address_line_2 VARCHAR(200) NULL,
        city VARCHAR(100) NOT NULL,
        district VARCHAR(100) NULL,
        province VARCHAR(100) NULL,
        postal_code VARCHAR(20) NULL,
        country VARCHAR(80) NOT NULL DEFAULT 'Sri Lanka',
        is_primary TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_addr_company (company_id, address_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_contacts (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        contact_type VARCHAR(40) NOT NULL DEFAULT 'GENERAL',
        contact_name VARCHAR(120) NOT NULL,
        designation VARCHAR(100) NULL,
        phone VARCHAR(30) NULL,
        mobile VARCHAR(30) NULL,
        email VARCHAR(150) NULL,
        is_primary TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_contact_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_directors (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        full_name VARCHAR(150) NOT NULL,
        nic_or_passport VARCHAR(60) NOT NULL,
        designation VARCHAR(100) NOT NULL DEFAULT 'Director',
        appointment_date DATE NOT NULL,
        resignation_date DATE NULL,
        is_authorized_signatory TINYINT(1) NOT NULL DEFAULT 0,
        signing_limit_lkr DECIMAL(16,2) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        notes TEXT NULL,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_dir_company (company_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_shareholders (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        shareholder_name VARCHAR(150) NOT NULL,
        shareholder_type VARCHAR(30) NOT NULL DEFAULT 'INDIVIDUAL',
        nic_or_reg_no VARCHAR(60) NOT NULL,
        share_class VARCHAR(40) NOT NULL DEFAULT 'ORDINARY',
        shares_held INT NOT NULL DEFAULT 0,
        ownership_percentage DECIMAL(6,3) NOT NULL,
        effective_from DATE NOT NULL,
        effective_to DATE NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        created_by CHAR(36) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_sh_company (company_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_ownership_history (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        shareholder_id CHAR(36) NOT NULL,
        change_type VARCHAR(30) NOT NULL,
        previous_percentage DECIMAL(6,3) NOT NULL DEFAULT 0.000,
        new_percentage DECIMAL(6,3) NOT NULL,
        reason TEXT NULL,
        recorded_by CHAR(36) NOT NULL,
        recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_own_hist_company (company_id, recorded_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_documents (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        document_code VARCHAR(40) NOT NULL,
        category VARCHAR(50) NOT NULL,
        title VARCHAR(180) NOT NULL,
        current_version INT NOT NULL DEFAULT 1,
        expiry_date DATE NULL,
        renewal_reminder_days INT NOT NULL DEFAULT 30,
        verification_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
        restricted_access TINYINT(1) NOT NULL DEFAULT 0,
        verified_by CHAR(36) NULL,
        verified_at TIMESTAMP NULL,
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_comp_doc_code (company_id, document_code),
        INDEX idx_comp_doc_company (company_id, category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_document_versions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        document_id CHAR(36) NOT NULL,
        version_number INT NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size_bytes INT NOT NULL,
        storage_ref VARCHAR(500) NOT NULL,
        checksum_sha256 VARCHAR(64) NULL,
        uploaded_by CHAR(36) NOT NULL,
        uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_comp_doc_ver (document_id, version_number),
        INDEX idx_comp_doc_ver_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_branding (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        logo_url VARCHAR(500) NULL,
        primary_color VARCHAR(20) NOT NULL DEFAULT '#064e3b',
        accent_color VARCHAR(20) NOT NULL DEFAULT '#d97706',
        letterhead_header TEXT NULL,
        letterhead_footer TEXT NULL,
        invoice_footer TEXT NULL,
        quotation_footer TEXT NULL,
        po_footer TEXT NULL,
        delivery_note_footer TEXT NULL,
        email_signature TEXT NULL,
        updated_by CHAR(36) NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_comp_branding_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_business_activities (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        activity_code VARCHAR(40) NOT NULL,
        activity_name VARCHAR(180) NOT NULL,
        category VARCHAR(50) NOT NULL,
        is_primary TINYINT(1) NOT NULL DEFAULT 0,
        license_number VARCHAR(80) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_act_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_financial_settings (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        base_currency VARCHAR(10) NOT NULL DEFAULT 'LKR',
        fiscal_year_start_month INT NOT NULL DEFAULT 4,
        fiscal_year_end_month INT NOT NULL DEFAULT 3,
        tax_regime_reference VARCHAR(120) NULL,
        billing_legal_name VARCHAR(200) NULL,
        billing_address TEXT NULL,
        reporting_entity_code VARCHAR(60) NULL,
        accounting_module_ref VARCHAR(60) NOT NULL DEFAULT 'M36',
        updated_by CHAR(36) NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_comp_fin_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_status_history (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        previous_status VARCHAR(40) NULL,
        new_status VARCHAR(40) NOT NULL,
        reason TEXT NOT NULL,
        approval_reference CHAR(36) NULL,
        changed_by CHAR(36) NOT NULL,
        changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_stat_hist_company (company_id, changed_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS company_approval_requests (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        request_type VARCHAR(40) NOT NULL,
        target_status VARCHAR(40) NOT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
        submitted_by CHAR(36) NOT NULL,
        reviewed_by CHAR(36) NULL,
        reviewed_at TIMESTAMP NULL,
        review_notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_comp_app_req (company_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS company_approval_requests`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_status_history`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_financial_settings`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_business_activities`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_branding`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_document_versions`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_documents`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_ownership_history`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_shareholders`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_directors`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_contacts`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_addresses`);
    await queryRunner.query(`DROP TABLE IF EXISTS company_legal_details`);
  }
}
