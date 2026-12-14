import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('companies')
export class CompanyEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 32, nullable: true })
  company_code: string | null;

  @Column({ type: 'varchar', length: 255, unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  legal_name: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  trading_name: string | null;

  @Column({ type: 'varchar', length: 50, default: 'PVT_LTD' })
  company_type: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  registration_number: string;

  @Column({ type: 'date', nullable: true })
  registration_date: string | null;

  @Column({ type: 'varchar', length: 80, default: 'Sri Lanka' })
  country: string;

  @Column({ type: 'varchar', length: 120, default: 'Rice Milling & Grain Processing' })
  industry: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  main_business_activity: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  website: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  tin_number: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  vat_number: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  svat_number: string | null;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 50, default: 'ACTIVE' })
  status: string; // DRAFT, PENDING_APPROVAL, ACTIVE, SUSPENDED, INACTIVE, CLOSED

  @Column({ type: 'varchar', length: 10, default: 'LKR' })
  currency: string;

  @Column({ type: 'varchar', length: 50, default: 'Asia/Colombo' })
  timezone: string;

  @Column({ type: 'char', length: 36, nullable: true })
  submitted_by: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @OneToMany(() => MillEntity, (mill) => mill.company)
  mills: MillEntity[];
}

@Entity('mills')
export class MillEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 32, nullable: true })
  mill_code: string | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 60, default: 'COMMERCIAL_MILL' })
  mill_type: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @ManyToOne(() => CompanyEntity, (company) => company.mills)
  @JoinColumn({ name: 'company_id' })
  company: CompanyEntity;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  manager_name: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  manager_employee_id: string | null;

  @Column({ type: 'varchar', length: 50, default: 'ACTIVE' })
  status: string; // DRAFT, PENDING_APPROVAL, ACTIVE, TEMPORARILY_CLOSED, MAINTENANCE_SHUTDOWN, SUSPENDED, INACTIVE, PERMANENTLY_CLOSED

  @Column({ type: 'float', nullable: true })
  gps_latitude: number;

  @Column({ type: 'float', nullable: true })
  gps_longitude: number;

  @Column({ type: 'char', length: 36, nullable: true })
  submitted_by: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @OneToMany(() => BranchEntity, (branch) => branch.mill)
  branches: BranchEntity[];
}

@Entity('branches')
export class BranchEntity extends BaseEntity {
  @Column({ type: 'char', length: 36, nullable: true })
  company_id: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  branch_code: string | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 60, default: 'SALES_BRANCH' })
  branch_type: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @ManyToOne(() => MillEntity, (mill) => mill.branches)
  @JoinColumn({ name: 'mill_id' })
  mill: MillEntity;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  manager_name: string | null;

  @Column({ type: 'varchar', length: 50, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'char', length: 36, nullable: true })
  submitted_by: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @OneToMany(() => WarehouseEntity, (warehouse) => warehouse.branch)
  warehouses: WarehouseEntity[];
}

@Entity('warehouses')
export class WarehouseEntity extends BaseEntity {
  @Column({ type: 'char', length: 36, nullable: true })
  company_id: string | null;

  @Column({ type: 'char', length: 36, nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  warehouse_code: string | null;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 50 })
  warehouse_type: string; // PADDY, FINISHED_RICE, BY_PRODUCTS, PACKAGING_MATERIALS, SPARE_PARTS, QUARANTINE

  @Column({ type: 'uuid' })
  branch_id: string;

  @ManyToOne(() => BranchEntity, (branch) => branch.warehouses)
  @JoinColumn({ name: 'branch_id' })
  branch: BranchEntity;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 50, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'float', nullable: true })
  capacity_kg: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  current_utilized_kg: string;

  @Column({ type: 'varchar', length: 30, default: 'SEGREGATED' })
  ownership_policy: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  manager_name: string | null;
}
