import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFinanceAccounting1766300000000 implements MigrationInterface {
  name = 'CreateFinanceAccounting1766300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`chart_of_accounts\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`account_code\` varchar(32) NOT NULL,
        \`account_name\` varchar(255) NOT NULL,
        \`account_type\` varchar(32) NOT NULL,
        \`sub_type\` varchar(48) NOT NULL DEFAULT 'GENERAL',
        \`is_system_account\` tinyint(1) NOT NULL DEFAULT 0,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_coa_company_code\` (\`company_id\`, \`account_code\`),
        INDEX \`IDX_coa_company_type\` (\`company_id\`, \`account_type\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`journal_entries\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NULL,
        \`entry_number\` varchar(32) NOT NULL,
        \`entry_date\` date NOT NULL,
        \`reference_type\` varchar(32) NOT NULL DEFAULT 'MANUAL',
        \`reference_id\` varchar(36) NULL,
        \`description\` text NOT NULL,
        \`total_debit_lkr\` decimal(14,2) NOT NULL,
        \`total_credit_lkr\` decimal(14,2) NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
        \`submitted_by\` varchar(36) NULL,
        \`approved_by\` varchar(36) NULL,
        \`posted_at\` timestamp NULL,
        \`reversal_of_entry_id\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_je_company_no\` (\`company_id\`, \`entry_number\`),
        INDEX \`IDX_je_company_date_status\` (\`company_id\`, \`entry_date\`, \`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`journal_lines\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`journal_entry_id\` varchar(36) NOT NULL,
        \`account_id\` varchar(36) NOT NULL,
        \`debit_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`credit_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`line_description\` varchar(255) NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_jl_entry\` (\`journal_entry_id\`),
        INDEX \`IDX_jl_account\` (\`account_id\`),
        CONSTRAINT \`FK_jl_entry\` FOREIGN KEY (\`journal_entry_id\`) REFERENCES \`journal_entries\`(\`id\`) ON DELETE RESTRICT,
        CONSTRAINT \`FK_jl_account\` FOREIGN KEY (\`account_id\`) REFERENCES \`chart_of_accounts\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`journal_lines\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`journal_entries\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`chart_of_accounts\``);
  }
}
