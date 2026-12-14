import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { FarmerEntity } from '../../farmers/entities/farmer.entity.js';
import { PaddyPurchaseEntity } from '../../procurement/entities/procurement.entity.js';

@Entity('farmer_payments')
@Index(['company_id', 'payment_number'], { unique: true })
@Index(['company_id', 'farmer_id', 'status'])
export class FarmerPaymentEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid', nullable: true })
  mill_id: string | null;

  @Column({ type: 'varchar', length: 32 })
  payment_number: string;

  @Column({ type: 'uuid' })
  farmer_id: string;

  @Column({ type: 'varchar', length: 32, default: 'SETTLEMENT' })
  payment_type: string;

  @Column({ type: 'varchar', length: 32, default: 'CASH' })
  payment_method: string;

  @Column({ type: 'date' })
  payment_date: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  allocated_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  unallocated_amount_lkr: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  bank_name: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  bank_reference: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  cheque_number: string | null;

  @Column({ type: 'varchar', length: 32, default: 'PENDING_APPROVAL' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approved_at: Date | null;

  @Column({ type: 'text', nullable: true })
  approval_notes: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => FarmerEntity)
  @JoinColumn({ name: 'farmer_id' })
  farmer: FarmerEntity;

  @OneToMany(() => FarmerPaymentAllocationEntity, (alloc) => alloc.payment)
  allocations: FarmerPaymentAllocationEntity[];
}

@Entity('farmer_payment_allocations')
@Index(['payment_id'])
@Index(['purchase_id'])
export class FarmerPaymentAllocationEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  payment_id: string;

  @Column({ type: 'uuid' })
  purchase_id: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  allocated_amount_lkr: string;

  @Column({ type: 'uuid', nullable: true })
  allocated_by: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => FarmerPaymentEntity, (payment) => payment.allocations)
  @JoinColumn({ name: 'payment_id' })
  payment: FarmerPaymentEntity;

  @ManyToOne(() => PaddyPurchaseEntity)
  @JoinColumn({ name: 'purchase_id' })
  purchase: PaddyPurchaseEntity;
}
