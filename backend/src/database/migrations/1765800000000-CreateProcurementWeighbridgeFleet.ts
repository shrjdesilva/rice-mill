import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProcurementWeighbridgeFleet1765800000000 implements MigrationInterface {
  name = 'CreateProcurementWeighbridgeFleet1765800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`vehicles\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`registration_number\` varchar(48) NOT NULL,
        \`vehicle_type\` varchar(32) NOT NULL DEFAULT 'LORRY',
        \`ownership_type\` varchar(32) NOT NULL DEFAULT 'COMPANY_OWNED',
        \`capacity_kg\` decimal(12,2) NULL,
        \`tare_weight_kg\` decimal(12,2) NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_vehicles_company_reg\` (\`company_id\`, \`registration_number\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`drivers\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`full_name\` varchar(255) NOT NULL,
        \`license_number\` varchar(64) NOT NULL,
        \`phone\` varchar(32) NOT NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_drivers_company_license\` (\`company_id\`, \`license_number\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`transport_trips\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`trip_number\` varchar(32) NOT NULL,
        \`trip_type\` varchar(32) NOT NULL DEFAULT 'FIELD_COLLECTION',
        \`vehicle_id\` varchar(36) NOT NULL,
        \`driver_id\` varchar(36) NOT NULL,
        \`origin_location\` varchar(255) NOT NULL,
        \`destination_location\` varchar(255) NOT NULL,
        \`trip_date\` date NOT NULL,
        \`fuel_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`driver_advance_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`other_expenses_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`total_trip_cost_lkr\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`status\` varchar(32) NOT NULL DEFAULT 'PLANNED',
        \`notes\` text NULL,
        \`created_by\` varchar(36) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_transport_trips_company_no\` (\`company_id\`, \`trip_number\`),
        INDEX \`IDX_transport_trips_mill_date\` (\`company_id\`, \`mill_id\`, \`trip_date\`),
        CONSTRAINT \`FK_trips_vehicle\` FOREIGN KEY (\`vehicle_id\`) REFERENCES \`vehicles\`(\`id\`) ON DELETE RESTRICT,
        CONSTRAINT \`FK_trips_driver\` FOREIGN KEY (\`driver_id\`) REFERENCES \`drivers\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`weighbridge_devices\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`device_code\` varchar(32) NOT NULL,
        \`model\` varchar(64) NOT NULL DEFAULT 'XK315A',
        \`connection_type\` varchar(32) NOT NULL DEFAULT 'RS232_DB9',
        \`com_port\` varchar(32) NULL,
        \`baud_rate\` int NOT NULL DEFAULT 9600,
        \`data_bits\` int NOT NULL DEFAULT 8,
        \`parity\` varchar(16) NOT NULL DEFAULT 'NONE',
        \`stop_bits\` int NOT NULL DEFAULT 1,
        \`protocol_verified\` tinyint(1) NOT NULL DEFAULT 0,
        \`last_calibration_date\` date NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'active',
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_wb_devices_company_code\` (\`company_id\`, \`device_code\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`weighbridge_tickets\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`ticket_number\` varchar(32) NOT NULL,
        \`device_id\` varchar(36) NULL,
        \`entry_mode\` varchar(32) NOT NULL DEFAULT 'MANUAL_AUTHORIZED',
        \`vehicle_number\` varchar(48) NOT NULL,
        \`driver_name\` varchar(150) NULL,
        \`farmer_id\` varchar(36) NULL,
        \`trip_id\` varchar(36) NULL,
        \`gross_weight_kg\` decimal(12,2) NOT NULL,
        \`tare_weight_kg\` decimal(12,2) NULL,
        \`net_weight_kg\` decimal(12,2) NULL,
        \`raw_serial_payload\` text NULL,
        \`status\` varchar(32) NOT NULL DEFAULT 'OPEN_GROSS',
        \`correction_of_ticket_id\` varchar(36) NULL,
        \`void_reason\` text NULL,
        \`captured_by\` varchar(36) NULL,
        \`verified_by\` varchar(36) NULL,
        \`verified_at\` timestamp NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_wb_tickets_company_no\` (\`company_id\`, \`ticket_number\`),
        INDEX \`IDX_wb_tickets_mill_status\` (\`company_id\`, \`mill_id\`, \`status\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS \`paddy_purchases\` (
        \`id\` varchar(36) NOT NULL,
        \`created_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` timestamp(0) NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        \`deleted_at\` timestamp NULL,
        \`company_id\` varchar(36) NOT NULL,
        \`mill_id\` varchar(36) NOT NULL,
        \`purchase_number\` varchar(32) NOT NULL,
        \`procurement_mode\` varchar(32) NOT NULL DEFAULT 'MILL_GATE',
        \`purchase_date\` date NOT NULL,
        \`farmer_id\` varchar(36) NOT NULL,
        \`farm_id\` varchar(36) NULL,
        \`variety_id\` varchar(36) NOT NULL,
        \`quality_grade\` varchar(32) NOT NULL DEFAULT 'STANDARD',
        \`season\` varchar(32) NOT NULL DEFAULT 'ALL',
        \`location_district\` varchar(100) NULL,
        \`weighbridge_ticket_id\` varchar(36) NULL,
        \`trip_id\` varchar(36) NULL,
        \`gross_weight_kg\` decimal(12,2) NOT NULL,
        \`tare_weight_kg\` decimal(12,2) NOT NULL,
        \`net_weight_kg\` decimal(12,2) NOT NULL,
        \`moisture_percent\` decimal(5,2) NOT NULL,
        \`foreign_matter_percent\` decimal(5,2) NOT NULL DEFAULT 0.00,
        \`price_rule_id\` varchar(36) NULL,
        \`base_price_per_kg_lkr\` decimal(12,2) NOT NULL,
        \`applied_rate_per_kg_lkr\` decimal(12,2) NOT NULL,
        \`deduction_weight_kg\` decimal(12,2) NOT NULL DEFAULT 0.00,
        \`payable_weight_kg\` decimal(12,2) NOT NULL,
        \`gross_amount_lkr\` decimal(14,2) NOT NULL,
        \`net_payable_lkr\` decimal(14,2) NOT NULL,
        \`target_warehouse\` varchar(150) NOT NULL DEFAULT 'Main Paddy Warehouse',
        \`status\` varchar(32) NOT NULL DEFAULT 'SUBMITTED',
        \`submitted_by\` varchar(36) NULL,
        \`verified_by\` varchar(36) NULL,
        \`approved_by\` varchar(36) NULL,
        \`approved_at\` timestamp NULL,
        \`approval_notes\` text NULL,
        \`posted_paddy_lot_id\` varchar(36) NULL,
        \`notes\` text NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`IDX_paddy_purchases_company_no\` (\`company_id\`, \`purchase_number\`),
        INDEX \`IDX_paddy_purchases_mill_status\` (\`company_id\`, \`mill_id\`, \`status\`),
        INDEX \`IDX_paddy_purchases_farmer\` (\`company_id\`, \`farmer_id\`),
        CONSTRAINT \`FK_purchases_farmer\` FOREIGN KEY (\`farmer_id\`) REFERENCES \`farmers\`(\`id\`) ON DELETE RESTRICT,
        CONSTRAINT \`FK_purchases_variety\` FOREIGN KEY (\`variety_id\`) REFERENCES \`paddy_varieties\`(\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`paddy_purchases\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`weighbridge_tickets\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`weighbridge_devices\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`transport_trips\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`drivers\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`vehicles\``);
  }
}
