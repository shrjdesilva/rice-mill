import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';

@Entity('companies')
export class CompanyEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  registration_number: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string; // active, inactive, suspended

  @Column({ type: 'varchar', length: 10, default: 'LKR' })
  currency: string; // Sri Lankan Rupee

  @Column({ type: 'varchar', length: 50, default: 'Asia/Colombo' })
  timezone: string;

  @OneToMany(() => MillEntity, (mill) => mill.company)
  mills: MillEntity[];
}

@Entity('mills')
export class MillEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'uuid' })
  company_id: string;

  @ManyToOne(() => CompanyEntity, (company) => company.mills)
  @JoinColumn({ name: 'company_id' })
  company: CompanyEntity;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string; // active, inactive, suspended

  @Column({ type: 'float', nullable: true })
  gps_latitude: number;

  @Column({ type: 'float', nullable: true })
  gps_longitude: number;

  @OneToMany(() => BranchEntity, (branch) => branch.mill)
  branches: BranchEntity[];
}

@Entity('branches')
export class BranchEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @ManyToOne(() => MillEntity, (mill) => mill.branches)
  @JoinColumn({ name: 'mill_id' })
  mill: MillEntity;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string;

  @OneToMany(() => WarehouseEntity, (warehouse) => warehouse.branch)
  warehouses: WarehouseEntity[];
}

@Entity('warehouses')
export class WarehouseEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 50 })
  warehouse_type: string; // paddy, finished_goods, by_products, packaging, quarantine

  @Column({ type: 'uuid' })
  branch_id: string;

  @ManyToOne(() => BranchEntity, (branch) => branch.warehouses)
  @JoinColumn({ name: 'branch_id' })
  branch: BranchEntity;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 50, default: 'active' })
  status: string;

  @Column({ type: 'float', nullable: true })
  capacity_kg: number;
}
