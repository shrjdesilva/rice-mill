import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSalesReturnsCreditCollections1766200000000 implements MigrationInterface {
  name = 'CreateSalesReturnsCreditCollections1766200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`sales_orders\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`order_number\` varchar(32) NOT NULL,
        \`shop_id\` varchar(36) NOT NULL,
        \`order_date\` date NOT NULL,
        \`sale_type\` varchar(16) NOT NULL DEFAULT 'CASH',
        \`items\` json NOT NULL,
        \`subtotal_lkr\` decimal(14,2) NOT NULL,
        \`discount_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`tax_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`total_amount_lkr\` decimal(14,2) NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'CONFIRMED',
        \`credit_exception_reason\` text NULL,
        \`submitted_by\` varchar(36) NULL,
        \`credit_approved_by\` varchar(36) NULL,
        \`credit_approved_at\` timestamp NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_sales_orders_company_no\` (\`company_id\`, \`order_number\`),
        INDEX \`IDX_sales_orders_shop_status\` (\`company_id\`, \`shop_id\`, \`status\`),
        CONSTRAINT \`FK_sales_orders_shop\` FOREIGN KEY (\`shop_id\`) REFERENCES \`shops\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`sales_invoices\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`invoice_number\` varchar(32) NOT NULL,
        \`sales_order_id\` varchar(36) NULL,
        \`shop_id\` varchar(36) NOT NULL,
        \`invoice_date\` date NOT NULL,
        \`due_date\` date NOT NULL,
        \`sale_type\` varchar(16) NOT NULL DEFAULT 'CASH',
        \`gross_amount_lkr\` decimal(14,2) NOT NULL,
        \`paid_amount_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`credited_amount_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`outstanding_amount_lkr\` decimal(14,2) NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'OPEN',
        \`created_by\` varchar(36) NULL,
        \`reversed_by\` varchar(36) NULL,
        \`reversal_reason\` text NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_sales_invoices_company_no\` (\`company_id\`, \`invoice_number\`),
        INDEX \`IDX_sales_invoices_shop_status\` (\`company_id\`, \`shop_id\`, \`status\`),
        CONSTRAINT \`FK_sales_invoices_shop\` FOREIGN KEY (\`shop_id\`) REFERENCES \`shops\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`deliveries\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`delivery_number\` varchar(32) NOT NULL,
        \`sales_order_id\` varchar(36) NOT NULL,
        \`shop_id\` varchar(36) NOT NULL,
        \`vehicle_number\` varchar(48) NOT NULL,
        \`driver_name\` varchar(150) NOT NULL,
        \`route_name\` varchar(150) NULL,
        \`dispatch_date\` date NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'DISPATCHED',
        \`pod_receiver_name\` varchar(150) NULL,
        \`pod_received_at\` timestamp NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_deliveries_company_no\` (\`company_id\`, \`delivery_number\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`shop_returns\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`return_number\` varchar(32) NOT NULL,
        \`shop_id\` varchar(36) NOT NULL,
        \`original_invoice_id\` varchar(36) NOT NULL,
        \`return_date\` date NOT NULL,
        \`returned_qty_bags\` int NOT NULL,
        \`valuation_amount_lkr\` decimal(14,2) NOT NULL,
        \`reason\` text NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'REQUESTED',
        \`submitted_by\` varchar(36) NULL,
        \`authorized_by\` varchar(36) NULL,
        \`qc_inspected_by\` varchar(36) NULL,
        \`qc_disposition\` varchar(32) NULL,
        \`qc_notes\` text NULL,
        \`credit_note_number\` varchar(32) NULL,
        \`credit_note_amount_lkr\` decimal(14,2) NULL,
        \`credit_note_approved_by\` varchar(36) NULL,
        \`fresh_invoice_id\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_shop_returns_company_no\` (\`company_id\`, \`return_number\`),
        UNIQUE INDEX \`IDX_shop_returns_cn\` (\`company_id\`, \`credit_note_number\`),
        CONSTRAINT \`FK_shop_returns_invoice\` FOREIGN KEY (\`original_invoice_id\`) REFERENCES \`sales_invoices\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`customer_receipts\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`receipt_number\` varchar(32) NOT NULL,
        \`shop_id\` varchar(36) NOT NULL,
        \`receipt_date\` date NOT NULL,
        \`payment_method\` varchar(32) NOT NULL DEFAULT 'CASH',
        \`amount_lkr\` decimal(14,2) NOT NULL,
        \`allocated_amount_lkr\` decimal(14,2) NOT NULL DEFAULT 0.00,
        \`unallocated_amount_lkr\` decimal(14,2) NOT NULL,
        \`cheque_number\` varchar(64) NULL,
        \`bank_name\` varchar(120) NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'POSTED',
        \`collected_by\` varchar(36) NULL,
        \`bounced_reason\` text NULL,
        \`bounced_by\` varchar(36) NULL,
        \`bounced_at\` timestamp NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_customer_receipts_company_no\` (\`company_id\`, \`receipt_number\`),
        INDEX \`IDX_customer_receipts_shop\` (\`company_id\`, \`shop_id\`, \`status\`),
        CONSTRAINT \`FK_customer_receipts_shop\` FOREIGN KEY (\`shop_id\`) REFERENCES \`shops\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`customer_receipt_allocations\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`receipt_id\` varchar(36) NOT NULL,
        \`invoice_id\` varchar(36) NOT NULL,
        \`allocated_amount_lkr\` decimal(14,2) NOT NULL,
        \`allocated_by\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_cra_receipt\` (\`receipt_id\`),
        INDEX \`IDX_cra_invoice\` (\`invoice_id\`),
        CONSTRAINT \`FK_cra_receipt\` FOREIGN KEY (\`receipt_id\`) REFERENCES \`customer_receipts\`(\`id\`) ON DELETE RESTRICT,
        CONSTRAINT \`FK_cra_invoice\` FOREIGN KEY (\`invoice_id\`) REFERENCES \`sales_invoices\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`customer_receipt_allocations\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`customer_receipts\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`shop_returns\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`deliveries\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`sales_invoices\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`sales_orders\``);
  }
}
