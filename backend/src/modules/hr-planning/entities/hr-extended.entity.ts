import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('employee_advances')
export class EmployeeAdvanceEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  advance_code: string;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'date' })
  request_date: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  recovered_lkr: string;

  @Column({ type: 'text' })
  reason: string;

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

@Entity('employee_loans')
export class EmployeeLoanEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'varchar', length: 40 })
  loan_code: string;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'date' })
  start_date: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  principal_lkr: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  monthly_installment_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  remaining_balance_lkr: string;

  @Column({ type: 'text' })
  purpose: string;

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

@Entity('employee_performance_reviews')
export class EmployeePerformanceReviewEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'varchar', length: 40 })
  review_period: string;

  @Column({ type: 'decimal', precision: 3, scale: 2 })
  rating: string;

  @Column({ type: 'text', nullable: true })
  strengths: string | null;

  @Column({ type: 'text', nullable: true })
  improvement_areas: string | null;

  @Column({ type: 'char', length: 36 })
  reviewer_id: string;

  @CreateDateColumn()
  created_at: Date;
}

@Entity('employee_documents')
export class EmployeeDocumentEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'char', length: 36 })
  company_id: string;

  @Column({ type: 'char', length: 36 })
  employee_id: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ type: 'varchar', length: 180 })
  title: string;

  @Column({ type: 'varchar', length: 255 })
  file_name: string;

  @Column({ type: 'varchar', length: 100 })
  mime_type: string;

  @Column({ type: 'int' })
  file_size_bytes: number;

  @Column({ type: 'varchar', length: 500 })
  storage_ref: string;

  @Column({ type: 'date', nullable: true })
  expiry_date: string | null;

  @Column({ type: 'char', length: 36 })
  uploaded_by: string;

  @CreateDateColumn()
  created_at: Date;
}
