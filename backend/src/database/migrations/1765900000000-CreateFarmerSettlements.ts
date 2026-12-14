import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFarmerSettlements1765900000000 implements MigrationInterface {
  name = 'CreateFarmerSettlements1765900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`farmer_payments\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NULL,
        \`payment_number\` varchar(32) NOT NULL,
        \`farmer_id\` varchar(36) NOT NULL,
        \`payment_type\` varchar(32) NOT NULL DEFAULT 'SETTLEMENT',
        \`payment_method\` varchar(32) NOT NULL DEFAULT 'CASH',
        \`payment_date\` date NOT NULL,
        \`amount_lkr\` decimal(14,2) NOT NULL,
        \`allocated_amount_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`unallocated_amount_lkr\` decimal(14,2) NOT NULL,
        \`bank_name\` varchar(120) NULL,
        \`bank_reference\` varchar(120) NULL,
        \`cheque_number\` varchar(64) NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
        \`submitted_by\` varchar(36) NULL,
        \`approved_by\` varchar(36) NULL,
        \`approved_at\` timestamp NULL,
        \`approval_notes\` text NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_farmer_payments_company_no\` (\`company_id\`, \`payment_number\`),
        INDEX \`IDX_farmer_payments_farmer_status\` (\`company_id\`, \`farmer_id\`, \`status\`),
        CONSTRAINT \`FK_farmer_payments_farmer\` FOREIGN KEY (\`farmer_id\`) REFERENCES \`farmers\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`farmer_payment_allocations\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`payment_id\` varchar(36) NOT NULL,
        \`purchase_id\` varchar(36) NOT NULL,
        \`allocated_amount_lkr\` decimal(14,2) NOT NULL,
        \`allocated_by\` varchar(36) NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_fpa_payment\` (\`payment_id\`),
        INDEX \`IDX_fpa_purchase\` (\`purchase_id\`),
        CONSTRAINT \`FK_fpa_payment\` FOREIGN KEY (\`payment_id\`) REFERENCES \`farmer_payments\`(\`id\`) ON DELETE RESTRICT,
        CONSTRAINT \`FK_fpa_purchase\` FOREIGN KEY (\`purchase_id\`) REFERENCES \`paddy_purchases\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`farmer_payment_allocations\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`farmer_payments\``);
  }
}
