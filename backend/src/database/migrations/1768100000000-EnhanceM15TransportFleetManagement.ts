import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceM15TransportFleetManagement1768100000000 implements MigrationInterface {
  name = 'EnhanceM15TransportFleetManagement1768100000000';

  private async addColumnIfMissing(
    queryRunner: QueryRunner,
    table: string,
    column: string,
    definition: string,
  ): Promise<void> {
    const rows: Array<{ cnt: number | string }> = await queryRunner.query(
      `SELECT COUNT(*) AS cnt
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = ?
         AND COLUMN_NAME = ?`,
      [table, column],
    );
    const exists = Number(rows?.[0]?.cnt ?? 0) > 0;
    if (!exists) {
      await queryRunner.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    }
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.addColumnIfMissing(
      queryRunner,
      'vehicles',
      'current_odometer_km',
      "DECIMAL(12,2) NOT NULL DEFAULT '0.00'",
    );
    await this.addColumnIfMissing(queryRunner, 'vehicles', 'insurance_expiry', 'DATE NULL');
    await this.addColumnIfMissing(queryRunner, 'vehicles', 'revenue_licence_expiry', 'DATE NULL');
    await this.addColumnIfMissing(queryRunner, 'vehicles', 'emission_test_expiry', 'DATE NULL');
    await this.addColumnIfMissing(queryRunner, 'vehicles', 'contractor_id', 'CHAR(36) NULL');
    await this.addColumnIfMissing(
      queryRunner,
      'vehicles',
      'fuel_type',
      "VARCHAR(24) NOT NULL DEFAULT 'DIESEL'",
    );

    await this.addColumnIfMissing(queryRunner, 'drivers', 'licence_expiry', 'DATE NULL');
    await this.addColumnIfMissing(
      queryRunner,
      'drivers',
      'availability_status',
      "VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE'",
    );
    await this.addColumnIfMissing(
      queryRunner,
      'drivers',
      'employment_type',
      "VARCHAR(30) NOT NULL DEFAULT 'COMPANY_EMPLOYEE'",
    );
    await this.addColumnIfMissing(queryRunner, 'drivers', 'contractor_id', 'CHAR(36) NULL');

    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'ownership_classification',
      "VARCHAR(30) NOT NULL DEFAULT 'COMPANY_OWNED'",
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'source_module',
      "VARCHAR(30) NOT NULL DEFAULT 'M13'",
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'transport_request_id',
      'CHAR(36) NULL',
    );
    await this.addColumnIfMissing(queryRunner, 'transport_trips', 'contractor_id', 'CHAR(36) NULL');
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'applied_rate_model',
      'VARCHAR(30) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'applied_rate_lkr',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'planned_load_kg',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'actual_load_kg',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'start_odometer_km',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'end_odometer_km',
      'DECIMAL(12,2) NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'distance_km',
      "DECIMAL(12,2) NOT NULL DEFAULT '0.00'",
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'scheduled_start_at',
      'TIMESTAMP NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'scheduled_end_at',
      'TIMESTAMP NULL',
    );
    await this.addColumnIfMissing(
      queryRunner,
      'transport_trips',
      'trip_closed_at',
      'TIMESTAMP NULL',
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m15_transport_contractors (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        contractor_code VARCHAR(40) NOT NULL,
        contractor_name VARCHAR(160) NOT NULL,
        contact_person VARCHAR(120) NULL,
        phone VARCHAR(40) NULL,
        rate_model VARCHAR(30) NOT NULL DEFAULT 'PER_KM',
        rate_amount_lkr DECIMAL(12,2) NOT NULL DEFAULT '0.00',
        effective_from DATE NOT NULL,
        effective_to DATE NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
        created_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m15_contractor_code (company_id, contractor_code),
        INDEX idx_m15_contractor_status (company_id, status, effective_from)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m15_transport_requests (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        mill_id CHAR(36) NOT NULL,
        request_number VARCHAR(40) NOT NULL,
        source_module VARCHAR(30) NOT NULL DEFAULT 'M13',
        source_transaction_ref VARCHAR(80) NULL,
        transport_type VARCHAR(40) NOT NULL DEFAULT 'FIELD_COLLECTION',
        ownership_classification VARCHAR(30) NOT NULL DEFAULT 'COMPANY_OWNED',
        pickup_location VARCHAR(255) NOT NULL,
        destination_location VARCHAR(255) NOT NULL,
        material_description VARCHAR(180) NOT NULL DEFAULT 'Paddy',
        estimated_qty_kg DECIMAL(12,2) NOT NULL DEFAULT '0.00',
        required_at TIMESTAMP NOT NULL,
        priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
        assigned_trip_id CHAR(36) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
        notes TEXT NULL,
        requested_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m15_req_no (company_id, request_number),
        INDEX idx_m15_req_status (company_id, mill_id, status, source_module)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m15_trip_stops (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        trip_id CHAR(36) NOT NULL,
        stop_sequence INT NOT NULL,
        stop_type VARCHAR(30) NOT NULL DEFAULT 'FIELD_PICKUP',
        farmer_id CHAR(36) NULL,
        location_name VARCHAR(255) NOT NULL,
        ownership_classification VARCHAR(30) NOT NULL DEFAULT 'COMPANY_OWNED',
        planned_qty_kg DECIMAL(12,2) NOT NULL DEFAULT '0.00',
        actual_qty_kg DECIMAL(12,2) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
        confirmed_at TIMESTAMP NULL,
        confirmed_by CHAR(36) NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m15_stops_trip (company_id, trip_id, stop_sequence)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m15_fuel_transactions (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        vehicle_id CHAR(36) NOT NULL,
        trip_id CHAR(36) NULL,
        receipt_number VARCHAR(64) NOT NULL,
        fuel_station VARCHAR(140) NULL,
        fuel_type VARCHAR(24) NOT NULL DEFAULT 'DIESEL',
        litres DECIMAL(12,2) NOT NULL,
        price_per_litre_lkr DECIMAL(12,2) NOT NULL,
        total_cost_lkr DECIMAL(14,2) NOT NULL,
        odometer_km DECIMAL(12,2) NOT NULL,
        previous_odometer_km DECIMAL(12,2) NOT NULL DEFAULT '0.00',
        distance_km DECIMAL(12,2) NOT NULL DEFAULT '0.00',
        fuel_efficiency_km_per_l DECIMAL(10,2) NULL,
        fueled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        recorded_by CHAR(36) NOT NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_m15_fuel_receipt (company_id, receipt_number),
        INDEX idx_m15_fuel_veh (company_id, vehicle_id, fueled_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m15_vehicle_maintenance (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        vehicle_id CHAR(36) NOT NULL,
        maintenance_number VARCHAR(40) NOT NULL,
        maintenance_type VARCHAR(30) NOT NULL DEFAULT 'PREVENTIVE',
        issue_description TEXT NOT NULL,
        service_vendor VARCHAR(160) NULL,
        estimated_cost_lkr DECIMAL(14,2) NOT NULL DEFAULT '0.00',
        actual_cost_lkr DECIMAL(14,2) NULL,
        odometer_at_service_km DECIMAL(12,2) NOT NULL DEFAULT '0.00',
        next_service_due_km DECIMAL(12,2) NULL,
        next_service_due_date DATE NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS',
        reported_by CHAR(36) NOT NULL,
        released_by CHAR(36) NULL,
        released_at TIMESTAMP NULL,
        release_notes TEXT NULL,
        started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP NULL,
        UNIQUE KEY uq_m15_maint_no (company_id, maintenance_number),
        INDEX idx_m15_maint_veh (company_id, vehicle_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m15_trip_expenses (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        trip_id CHAR(36) NOT NULL,
        expense_category VARCHAR(40) NOT NULL,
        amount_lkr DECIMAL(14,2) NOT NULL,
        receipt_ref VARCHAR(80) NULL,
        description TEXT NULL,
        recorded_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m15_exp_trip (company_id, trip_id, expense_category)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS m15_cost_allocations (
        id CHAR(36) NOT NULL PRIMARY KEY,
        company_id CHAR(36) NOT NULL,
        trip_id CHAR(36) NOT NULL,
        allocation_target VARCHAR(40) NOT NULL,
        target_reference_id VARCHAR(80) NULL,
        ownership_classification VARCHAR(30) NOT NULL DEFAULT 'COMPANY_OWNED',
        allocated_amount_lkr DECIMAL(14,2) NOT NULL,
        allocation_basis VARCHAR(40) NOT NULL DEFAULT 'ACTUAL_TRIP_COST',
        notes TEXT NULL,
        allocated_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_m15_alloc_trip (company_id, trip_id, allocation_target)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS m15_cost_allocations`);
    await queryRunner.query(`DROP TABLE IF EXISTS m15_trip_expenses`);
    await queryRunner.query(`DROP TABLE IF EXISTS m15_vehicle_maintenance`);
    await queryRunner.query(`DROP TABLE IF EXISTS m15_fuel_transactions`);
    await queryRunner.query(`DROP TABLE IF EXISTS m15_trip_stops`);
    await queryRunner.query(`DROP TABLE IF EXISTS m15_transport_requests`);
    await queryRunner.query(`DROP TABLE IF EXISTS m15_transport_contractors`);
  }
}
