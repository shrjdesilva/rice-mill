import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m15_transport_contractors')
export class M15TransportContractorEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  contractor_code: string;

  @Column({ type: 'varchar', length: 160 })
  contractor_name: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  contact_person: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PER_KM' })
  rate_model: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  rate_amount_lkr: string;

  @Column({ type: 'date' })
  effective_from: string;

  @Column({ type: 'date', nullable: true })
  effective_to: string | null;

  @Column({ type: 'varchar', length: 30, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m15_transport_requests')
export class M15TransportRequestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  request_number: string;

  @Column({ type: 'varchar', length: 30, default: 'M13' })
  source_module: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  source_transaction_ref: string | null;

  @Column({ type: 'varchar', length: 40, default: 'FIELD_COLLECTION' })
  transport_type: string;

  @Column({ type: 'varchar', length: 30, default: 'COMPANY_OWNED' })
  ownership_classification: string;

  @Column({ type: 'varchar', length: 255 })
  pickup_location: string;

  @Column({ type: 'varchar', length: 255 })
  destination_location: string;

  @Column({ type: 'varchar', length: 180, default: 'Paddy' })
  material_description: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  estimated_qty_kg: string;

  @Column({ type: 'timestamp' })
  required_at: Date;

  @Column({ type: 'varchar', length: 20, default: 'NORMAL' })
  priority: string;

  @Column({ type: 'uuid', nullable: true })
  assigned_trip_id: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid' })
  requested_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m15_trip_stops')
export class M15TripStopEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  trip_id: string;

  @Column({ type: 'int' })
  stop_sequence: number;

  @Column({ type: 'varchar', length: 30, default: 'FIELD_PICKUP' })
  stop_type: string;

  @Column({ type: 'uuid', nullable: true })
  farmer_id: string | null;

  @Column({ type: 'varchar', length: 255 })
  location_name: string;

  @Column({ type: 'varchar', length: 30, default: 'COMPANY_OWNED' })
  ownership_classification: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  planned_qty_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  actual_qty_kg: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  confirmed_at: Date | null;

  @Column({ type: 'uuid', nullable: true })
  confirmed_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m15_fuel_transactions')
export class M15FuelTransactionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  vehicle_id: string;

  @Column({ type: 'uuid', nullable: true })
  trip_id: string | null;

  @Column({ type: 'varchar', length: 64 })
  receipt_number: string;

  @Column({ type: 'varchar', length: 140, nullable: true })
  fuel_station: string | null;

  @Column({ type: 'varchar', length: 24, default: 'DIESEL' })
  fuel_type: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  litres: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price_per_litre_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  total_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  odometer_km: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  previous_odometer_km: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  distance_km: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  fuel_efficiency_km_per_l: string | null;

  @Column({ type: 'timestamp' })
  fueled_at: Date;

  @Column({ type: 'uuid' })
  recorded_by: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m15_vehicle_maintenance')
export class M15VehicleMaintenanceEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  vehicle_id: string;

  @Column({ type: 'varchar', length: 40 })
  maintenance_number: string;

  @Column({ type: 'varchar', length: 30, default: 'PREVENTIVE' })
  maintenance_type: string;

  @Column({ type: 'text' })
  issue_description: string;

  @Column({ type: 'varchar', length: 160, nullable: true })
  service_vendor: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  estimated_cost_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  actual_cost_lkr: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  odometer_at_service_km: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  next_service_due_km: string | null;

  @Column({ type: 'date', nullable: true })
  next_service_due_date: string | null;

  @Column({ type: 'varchar', length: 30, default: 'IN_PROGRESS' })
  status: string;

  @Column({ type: 'uuid' })
  reported_by: string;

  @Column({ type: 'uuid', nullable: true })
  released_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  released_at: Date | null;

  @Column({ type: 'text', nullable: true })
  release_notes: string | null;

  @Column({ type: 'timestamp' })
  started_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date | null;
}

@Entity('m15_trip_expenses')
export class M15TripExpenseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  trip_id: string;

  @Column({ type: 'varchar', length: 40 })
  expense_category: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount_lkr: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  receipt_ref: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid' })
  recorded_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m15_cost_allocations')
export class M15CostAllocationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  trip_id: string;

  @Column({ type: 'varchar', length: 40 })
  allocation_target: string;

  @Column({ type: 'varchar', length: 80, nullable: true })
  target_reference_id: string | null;

  @Column({ type: 'varchar', length: 30, default: 'COMPANY_OWNED' })
  ownership_classification: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  allocated_amount_lkr: string;

  @Column({ type: 'varchar', length: 40, default: 'ACTUAL_TRIP_COST' })
  allocation_basis: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid' })
  allocated_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
