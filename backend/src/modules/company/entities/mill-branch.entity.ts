import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('mill_capacities')
export class MillCapacityEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  capacity_value: string;

  @Column({ type: 'varchar', length: 20, default: 'MT' })
  unit: string;

  @Column({ type: 'varchar', length: 30, default: 'PER_DAY' })
  time_basis: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  updated_by: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('mill_infrastructure')
export class MillInfrastructureEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  specification: string | null;

  @Column({ type: 'varchar', length: 30, default: 'OPERATIONAL' })
  status: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('mill_operating_schedules')
export class MillOperatingScheduleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  schedule_type: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  operating_days: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  start_time: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  end_time: string | null;

  @Column({ type: 'date', nullable: true })
  effective_from: string | null;

  @Column({ type: 'date', nullable: true })
  effective_to: string | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('mill_departments')
export class MillDepartmentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  department_code: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  head_name: string | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('employee_location_assignments')
export class EmployeeLocationAssignmentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  mill_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  branch_id: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PRIMARY' })
  assignment_type: string;

  @Column({ type: 'date' })
  start_date: string;

  @Column({ type: 'date', nullable: true })
  end_date: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  reporting_manager_name: string | null;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  is_active: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('mill_business_configs')
export class MillBusinessConfigEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36, unique: true })
  mill_id: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '60.00' })
  default_yield_benchmark_pct: string;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  allow_customer_milling: boolean;

  @Column({ type: 'tinyint', width: 1, default: 1 })
  allow_inter_mill_transfers: boolean;

  @Column({ type: 'decimal', precision: 4, scale: 2, default: '8.00' })
  default_shift_hours: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  updated_by: string | null;

  @UpdateDateColumn()
  updated_at: Date;
}

@Entity('mill_status_history')
export class MillStatusHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  previous_status: string | null;

  @Column({ type: 'varchar', length: 40 })
  new_status: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'char', length: 36 })
  changed_by: string;

  @CreateDateColumn()
  changed_at: Date;
}

@Entity('mill_shutdown_records')
export class MillShutdownRecordEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  shutdown_type: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'date' })
  start_date: string;

  @Column({ type: 'date', nullable: true })
  planned_reopen_date: string | null;

  @Column({ type: 'date', nullable: true })
  actual_reopen_date: string | null;

  @Column({ type: 'varchar', length: 120 })
  responsible_person: string;

  @Column({ type: 'varchar', length: 30, default: 'OPEN' })
  status: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  reopened_by: string | null;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('inter_mill_transfers')
export class InterMillTransferEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  transfer_code: string;

  @Column({ type: 'varchar', length: 30 })
  transfer_type: string;

  @Column({ type: 'char', length: 36 })
  source_mill_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  dest_mill_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  dest_branch_id: string | null;

  @Column({ type: 'varchar', length: 200 })
  item_description: string;

  @Column({ type: 'varchar', length: 30, default: 'COMPANY_OWNED' })
  ownership_type: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  quantity_kg: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  received_kg: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  discrepancy_kg: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  received_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  created_at: Date;
}
