import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('employee_attendance')
export class EmployeeAttendanceEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  mill_id: string | null;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'date' })
  attendance_date: string;

  @Column({ type: 'varchar', length: 50, default: 'DAY_SHIFT' })
  shift_name: string;

  @Column({ type: 'varchar', length: 20, default: 'PRESENT' })
  status: string;

  @Column({ type: 'varchar', length: 16, nullable: true })
  clock_in_time: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  clock_out_time: string | null;

  @Column({ type: 'decimal', precision: 6, scale: 2, default: '8.00' })
  regular_hours: string;

  @Column({ type: 'decimal', precision: 6, scale: 2, default: '0.00' })
  overtime_hours: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  recorded_by: string | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('employee_leave_requests')
export class EmployeeLeaveRequestEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'varchar', length: 30 })
  leave_type: string;

  @Column({ type: 'date' })
  start_date: string;

  @Column({ type: 'date' })
  end_date: string;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  days_requested: string;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'char', length: 36 })
  submitted_by: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('payroll_runs')
export class PayrollRunEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36, nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 40 })
  payroll_code: string;

  @Column({ type: 'varchar', length: 16 })
  pay_period: string;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  basic_salary_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  overtime_pay_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  allowances_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  advance_deduction_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  loan_deduction_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  other_deductions_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  net_pay_lkr: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'char', length: 36 })
  submitted_by: string;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  paid_at: Date | null;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('production_schedules')
export class ProductionScheduleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  mill_id: string;

  @Column({ type: 'varchar', length: 40 })
  schedule_code: string;

  @Column({ type: 'date' })
  schedule_date: string;

  @Column({ type: 'varchar', length: 50, default: 'DAY_SHIFT' })
  shift_name: string;

  @Column({ type: 'varchar', length: 100 })
  paddy_variety: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  planned_input_kg: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: '60.00' })
  benchmark_yield_percent: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  planned_output_kg: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  actual_output_kg: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  variance_kg: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  machine_id: string | null;

  @Column({ type: 'varchar', length: 20, default: 'NORMAL' })
  priority: string;

  @Column({ type: 'varchar', length: 30, default: 'PLANNED' })
  status: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'char', length: 36 })
  created_by: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
