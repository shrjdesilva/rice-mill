import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserMillAccess1765500000000 implements MigrationInterface {
  name = 'CreateUserMillAccess1765500000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE user_mill_access (
        id varchar(36) NOT NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        deleted_at datetime NULL,
        user_id varchar(36) NOT NULL,
        mill_id varchar(36) NOT NULL,
        company_id varchar(36) NOT NULL,
        granted_by varchar(36) NOT NULL,
        status enum('active', 'revoked') NOT NULL DEFAULT 'active',
        granted_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        revoked_at timestamp NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_user_mill_access_user_mill (user_id, mill_id),
        KEY ix_user_mill_access_company_mill_status (company_id, mill_id, status),
        KEY ix_user_mill_access_user_status (user_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE user_mill_access');
  }
}
