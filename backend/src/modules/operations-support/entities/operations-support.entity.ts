import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('suppliers')
@Index(['company_id', 'supplier_code'], { unique: true })
export class SupplierEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 32 })
  supplier_code: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 32, default: 'GENERAL' })
  category: string;

  @Column({ type: 'varchar', length: 32 })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  tax_reg_no: string | null;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status: string;
}

@Entity('supplier_purchase_orders')
@Index(['company_id', 'po_number'], { unique: true })
export class SupplierPurchaseOrderEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  po_number: string;

  @Column({ type: 'uuid' })
  supplier_id: string;

  @Column({ type: 'date' })
  po_date: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  total_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  grn_received_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  invoiced_amount_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'PENDING' })
  three_way_match_status: string;

  @Column({ type: 'varchar', length: 32, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @ManyToOne(() => SupplierEntity)
  @JoinColumn({ name: 'supplier_id' })
  supplier: SupplierEntity;
}

@Entity('mill_machines')
@Index(['company_id', 'machine_code'], { unique: true })
export class MillMachineEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  machine_code: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 32 })
  machine_type: string;

  @Column({ type: 'varchar', length: 32, default: 'OPERATIONAL' })
  status: string;

  @Column({ type: 'date', nullable: true })
  last_service_date: string | null;

  @Column({ type: 'date', nullable: true })
  next_service_date: string | null;
}

@Entity('maintenance_work_orders')
@Index(['company_id', 'work_order_number'], { unique: true })
export class MaintenanceWorkOrderEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  work_order_number: string;

  @Column({ type: 'uuid' })
  machine_id: string;

  @Column({ type: 'varchar', length: 32, default: 'PREVENTIVE' })
  maintenance_type: string;

  @Column({ type: 'date' })
  reported_date: string;

  @Column({ type: 'decimal', precision: 8, scale: 2, default: '0.00' })
  downtime_hours: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  spare_parts_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  labour_cost_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  total_cost_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'OPEN' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  completed_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => MillMachineEntity)
  @JoinColumn({ name: 'machine_id' })
  machine: MillMachineEntity;
}

@Entity('utility_logs')
@Index(['company_id', 'mill_id', 'log_date'])
export class UtilityLogEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'date' })
  log_date: string;

  @Column({ type: 'varchar', length: 32 })
  utility_type: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  meter_reading_start: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  meter_reading_end: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  consumption_units: string;

  @Column({ type: 'varchar', length: 32, default: 'kWh' })
  unit_of_measure: string;

  @Column({ type: 'decimal', precision: 12, scale: 4 })
  unit_rate_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  total_cost_lkr: string;

  @Column({ type: 'uuid', nullable: true })
  recorded_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}
