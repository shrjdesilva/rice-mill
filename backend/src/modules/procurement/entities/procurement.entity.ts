import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { FarmerEntity } from '../../farmers/entities/farmer.entity.js';
import { PaddyVarietyEntity } from '../../paddy-pricing/entities/paddy-pricing.entity.js';

@Entity('vehicles')
@Index(['company_id', 'registration_number'], { unique: true })
export class VehicleEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 48 })
  registration_number: string;

  @Column({ type: 'varchar', length: 32, default: 'LORRY' })
  vehicle_type: string;

  @Column({ type: 'varchar', length: 32, default: 'COMPANY_OWNED' })
  ownership_type: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  capacity_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  tare_weight_kg: string | null;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  current_odometer_km: string;

  @Column({ type: 'date', nullable: true })
  insurance_expiry: string | null;

  @Column({ type: 'date', nullable: true })
  revenue_licence_expiry: string | null;

  @Column({ type: 'date', nullable: true })
  emission_test_expiry: string | null;

  @Column({ type: 'uuid', nullable: true })
  contractor_id: string | null;

  @Column({ type: 'varchar', length: 24, default: 'DIESEL' })
  fuel_type: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('drivers')
@Index(['company_id', 'license_number'], { unique: true })
export class DriverEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 255 })
  full_name: string;

  @Column({ type: 'varchar', length: 64 })
  license_number: string;

  @Column({ type: 'varchar', length: 32 })
  phone: string;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @Column({ type: 'date', nullable: true })
  licence_expiry: string | null;

  @Column({ type: 'varchar', length: 30, default: 'AVAILABLE' })
  availability_status: string;

  @Column({ type: 'varchar', length: 30, default: 'COMPANY_EMPLOYEE' })
  employment_type: string;

  @Column({ type: 'uuid', nullable: true })
  contractor_id: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('transport_trips')
@Index(['company_id', 'trip_number'], { unique: true })
@Index(['company_id', 'mill_id', 'trip_date'])
export class TransportTripEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  trip_number: string;

  @Column({ type: 'varchar', length: 32, default: 'FIELD_COLLECTION' })
  trip_type: string;

  @Column({ type: 'uuid' })
  vehicle_id: string;

  @Column({ type: 'uuid' })
  driver_id: string;

  @Column({ type: 'varchar', length: 255 })
  origin_location: string;

  @Column({ type: 'varchar', length: 255 })
  destination_location: string;

  @Column({ type: 'date' })
  trip_date: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  fuel_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  driver_advance_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  other_expenses_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  total_trip_cost_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'PLANNED' })
  status: string;

  @Column({ type: 'varchar', length: 30, default: 'COMPANY_OWNED' })
  ownership_classification: string;

  @Column({ type: 'varchar', length: 30, default: 'M13' })
  source_module: string;

  @Column({ type: 'uuid', nullable: true })
  transport_request_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  contractor_id: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  applied_rate_model: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  applied_rate_lkr: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  planned_load_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  actual_load_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  start_odometer_km: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  end_odometer_km: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  distance_km: string;

  @Column({ type: 'timestamp', nullable: true })
  scheduled_start_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  scheduled_end_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  trip_closed_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  created_by: string | null;

  @ManyToOne(() => VehicleEntity)
  @JoinColumn({ name: 'vehicle_id' })
  vehicle: VehicleEntity;

  @ManyToOne(() => DriverEntity)
  @JoinColumn({ name: 'driver_id' })
  driver: DriverEntity;
}

@Entity('weighbridge_devices')
@Index(['company_id', 'device_code'], { unique: true })
export class WeighbridgeDeviceEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  device_code: string;

  @Column({ type: 'varchar', length: 64, default: 'XK315A' })
  model: string;

  @Column({ type: 'varchar', length: 32, default: 'RS232_DB9' })
  connection_type: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  com_port: string | null;

  @Column({ type: 'int', default: 9600 })
  baud_rate: number;

  @Column({ type: 'int', default: 8 })
  data_bits: number;

  @Column({ type: 'varchar', length: 16, default: 'NONE' })
  parity: string;

  @Column({ type: 'int', default: 1 })
  stop_bits: number;

  @Column({ type: 'tinyint', default: 0 })
  protocol_verified: boolean;

  @Column({ type: 'date', nullable: true })
  last_calibration_date: string | null;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('weighbridge_tickets')
@Index(['company_id', 'ticket_number'], { unique: true })
@Index(['company_id', 'mill_id', 'status'])
export class WeighbridgeTicketEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  ticket_number: string;

  @Column({ type: 'uuid', nullable: true })
  device_id: string | null;

  @Column({ type: 'varchar', length: 32, default: 'MANUAL_AUTHORIZED' })
  entry_mode: string;

  @Column({ type: 'varchar', length: 48 })
  vehicle_number: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  driver_name: string | null;

  @Column({ type: 'uuid', nullable: true })
  farmer_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  trip_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  gross_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  tare_weight_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  net_weight_kg: string | null;

  @Column({ type: 'text', nullable: true })
  raw_serial_payload: string | null;

  @Column({ type: 'varchar', length: 32, default: 'OPEN_GROSS' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  correction_of_ticket_id: string | null;

  @Column({ type: 'text', nullable: true })
  void_reason: string | null;

  @Column({ type: 'uuid', nullable: true })
  captured_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  verified_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  verified_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('paddy_purchases')
@Index(['company_id', 'purchase_number'], { unique: true })
@Index(['company_id', 'mill_id', 'status'])
@Index(['company_id', 'farmer_id'])
export class PaddyPurchaseEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  purchase_number: string;

  @Column({ type: 'varchar', length: 32, default: 'MILL_GATE' })
  procurement_mode: string;

  @Column({ type: 'varchar', length: 40, default: 'COMPANY_PURCHASE' })
  ownership_classification: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  estimated_field_qty_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  actual_field_weight_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  mill_accepted_qty_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  rejected_qty_kg: string;

  @Column({ type: 'varchar', length: 20, default: 'FULL' })
  payment_arrangement: string;

  @Column({ type: 'boolean', default: false })
  discrepancy_hold: boolean;

  @Column({ type: 'date' })
  purchase_date: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'uuid', nullable: true })
  farm_id: string | null;

  @Column({ type: 'uuid' })
  variety_id: string;

  @Column({ type: 'varchar', length: 32, default: 'STANDARD' })
  quality_grade: string;

  @Column({ type: 'varchar', length: 32, default: 'ALL' })
  season: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  location_district: string | null;

  @Column({ type: 'uuid', nullable: true })
  weighbridge_ticket_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  trip_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  gross_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  tare_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  net_weight_kg: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  moisture_percent: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '0.00' })
  foreign_matter_percent: string;

  @Column({ type: 'uuid', nullable: true })
  price_rule_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  base_price_per_kg_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  applied_rate_per_kg_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  deduction_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  payable_weight_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  gross_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  net_payable_lkr: string;

  @Column({ type: 'varchar', length: 150, default: 'Main Paddy Warehouse' })
  target_warehouse: string;

  @Column({ type: 'varchar', length: 32, default: 'SUBMITTED' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  verified_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'text', nullable: true })
  approval_notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  posted_paddy_lot_id: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => FarmerEntity)
  @JoinColumn({ name: 'farmer_id' })
  farmer: FarmerEntity;

  @ManyToOne(() => PaddyVarietyEntity)
  @JoinColumn({ name: 'variety_id' })
  variety: PaddyVarietyEntity;
}
