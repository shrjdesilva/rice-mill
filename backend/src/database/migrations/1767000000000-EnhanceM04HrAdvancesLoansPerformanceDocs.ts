import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM04HrAdvancesLoansPerformanceDocs1767000000000 implements MigrationInterface {
  name = 'EnhanceM04HrAdvancesLoansPerformanceDocs1767000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_advances (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        advance_code VARCHAR(40) NOT NULL,
        employee_id CHAR(36) NOT NULL,
        request_date DATE NOT NULL,
        amount_lkr DECIMAL(14,2) NOT NULL,
        recovered_lkr DECIMAL(14,2) NOT NULL DEFAULT 0.00,
        reason TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        submitted_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_emp_adv_code (company_id, advance_code),
        INDEX idx_emp_adv_emp (company_id, employee_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_loans (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        loan_code VARCHAR(40) NOT NULL,
        employee_id CHAR(36) NOT NULL,
        start_date DATE NOT NULL,
        principal_lkr DECIMAL(14,2) NOT NULL,
        monthly_installment_lkr DECIMAL(12,2) NOT NULL,
        remaining_balance_lkr DECIMAL(14,2) NOT NULL,
        purpose TEXT NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL',
        submitted_by CHAR(36) NOT NULL,
        approved_by CHAR(36) NULL,
        approved_at TIMESTAMP NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_emp_loan_code (company_id, loan_code),
        INDEX idx_emp_loan_emp (company_id, employee_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_performance_reviews (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        employee_id CHAR(36) NOT NULL,
        review_period VARCHAR(40) NOT NULL,
        rating DECIMAL(3,2) NOT NULL,
        strengths TEXT NULL,
        improvement_areas TEXT NULL,
        reviewer_id CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_emp_perf_emp (company_id, employee_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS employee_documents (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        employee_id CHAR(36) NOT NULL,
        category VARCHAR(50) NOT NULL,
        title VARCHAR(180) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        file_size_bytes INT NOT NULL,
        storage_ref VARCHAR(500) NOT NULL,
        expiry_date DATE NULL,
        uploaded_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_emp_doc_emp (company_id, employee_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS employee_documents`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_performance_reviews`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_loans`);
    await queryRunner.query(`DROP TABLE IF EXISTS employee_advances`);
  }
}
