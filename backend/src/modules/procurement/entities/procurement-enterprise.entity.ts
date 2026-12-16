import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('m13_weight_discrepancies')
export class M13WeightDiscrepancyEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  purchase_id: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'uuid', nullable: true })
  vehicle_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  driver_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  procurement_officer_id: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  field_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  mill_net_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  difference_kg: string;

  @Column({ type: 'decimal', precision: 7, scale: 2 })
  difference_pct: string;

  @Column({ type: 'text', nullable: true })
  investigation_explanation: string | null;

  @Column({ type: 'text', nullable: true })
  evidence_note: string | null;

  @Column({ type: 'varchar', length: 30, default: 'OPEN_INVESTIGATION' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  m07_request_id: string | null;

  @Column({ type: 'uuid', nullable: true })
  reviewed_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  reviewed_at: Date | null;

  @Column({ type: 'text', nullable: true })
  decision_notes: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m13_payment_schedules')
export class M13PaymentScheduleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  purchase_id: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'varchar', length: 20, default: 'SCHEDULED' })
  arrangement_type: string;

  @Column({ type: 'int' })
  installment_no: number;

  @Column({ type: 'date' })
  due_date: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  scheduled_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  paid_amount_lkr: string;

  @Column({ type: 'varchar', length: 20, default: 'SCHEDULED' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  rescheduled_by: string | null;

  @Column({ type: 'text', nullable: true })
  rescheduled_reason: string | null;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m13_farmer_advances')
export class M13FarmerAdvanceEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 50 })
  advance_code: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  idempotency_key: string | null;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  agreement_ref: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  requested_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  allocated_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  unallocated_balance_lkr: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  m07_request_id: string | null;

  @Column({ type: 'uuid' })
  requested_by: string;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  payment_ref: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m13_advance_allocations')
export class M13AdvanceAllocationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  advance_id: string;

  @Column({ type: 'uuid' })
  purchase_id: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  allocated_amount_lkr: string;

  @Column({ type: 'uuid' })
  allocated_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

@Entity('m13_customer_milling_receivings')
export class M13CustomerMillingReceivingEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 50 })
  service_job_no: string;

  @Column({ type: 'varchar', length: 40, default: 'CUSTOMER_OWNED_MILLING_SERVICE' })
  ownership_classification: string;

  @Column({ type: 'varchar', length: 160 })
  customer_name: string;

  @Column({ type: 'varchar', length: 32 })
  customer_phone: string;

  @Column({ type: 'varchar', length: 80 })
  contract_ref: string;

  @Column({ type: 'uuid' })
  variety_id: string;

  @Column({ type: 'varchar', length: 48, nullable: true })
  vehicle_number: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  gross_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  tare_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  net_weight_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  accepted_qty_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  rejected_qty_kg: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 14 })
  moisture_percent: string;

  @Column({ type: 'varchar', length: 20, default: 'CUSTOMER' })
  whole_rice_owner: string;

  @Column({ type: 'varchar', length: 20, default: 'CUSTOMER' })
  broken_rice_owner: string;

  @Column({ type: 'varchar', length: 20, default: 'CUSTOMER' })
  bran_owner: string;

  @Column({ type: 'varchar', length: 20, default: 'MILL' })
  husk_owner: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  milling_fee_lkr: string;

  @Column({ type: 'uuid', nullable: true })
  customer_paddy_lot_id: string | null;

  @Column({ type: 'varchar', length: 30, default: 'RECEIVED' })
  status: string;

  @Column({ type: 'uuid' })
  created_by: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
