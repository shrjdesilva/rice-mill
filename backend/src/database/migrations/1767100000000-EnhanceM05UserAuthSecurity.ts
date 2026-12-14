import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM05UserAuthSecurity1767100000000 implements MigrationInterface {
  name = 'EnhanceM05UserAuthSecurity1767100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS user_login_history (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NULL,
        user_id CHAR(36) NULL,
        email VARCHAR(255) NOT NULL,
        status VARCHAR(40) NOT NULL,
        ip_address VARCHAR(64) NULL,
        user_agent VARCHAR(300) NULL,
        failure_reason VARCHAR(200) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_login_hist_user (user_id, created_at),
        INDEX idx_login_hist_comp (company_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS user_access_reviews (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        review_code VARCHAR(40) NOT NULL,
        target_user_id CHAR(36) NOT NULL,
        review_period VARCHAR(40) NOT NULL,
        decision VARCHAR(40) NOT NULL,
        notes TEXT NULL,
        reviewed_by CHAR(36) NOT NULL,
        reviewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_access_rev_code (company_id, review_code),
        INDEX idx_access_rev_comp (company_id, reviewed_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS user_access_reviews`);
    await queryRunner.query(`DROP TABLE IF EXISTS user_login_history`);
  }
}
