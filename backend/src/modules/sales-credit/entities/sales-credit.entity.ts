import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity.js';
import { ShopEntity } from '../../commercial-master/entities/commercial-master.entity.js';

@Entity('sales_orders')
@Index(['company_id', 'order_number'], { unique: true })
@Index(['company_id', 'shop_id', 'status'])
export class SalesOrderEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  order_number: string;

  @Column({ type: 'uuid' })
  shop_id: string;

  @Column({ type: 'date' })
  order_date: string;

  @Column({ type: 'varchar', length: 16, default: 'CASH' })
  sale_type: string;

  @Column({ type: 'json' })
  items: Array<{
    product_id: string;
    sku_code: string;
    name: string;
    qty_bags: number;
    unit_price_lkr: number;
    line_total_lkr: number;
  }>;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  subtotal_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  discount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  tax_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  total_amount_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'CONFIRMED' })
  status: string;

  @Column({ type: 'text', nullable: true })
  credit_exception_reason: string | null;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  credit_approved_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  credit_approved_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => ShopEntity)
  @JoinColumn({ name: 'shop_id' })
  shop: ShopEntity;
}

@Entity('sales_invoices')
@Index(['company_id', 'invoice_number'], { unique: true })
@Index(['company_id', 'shop_id', 'status'])
export class SalesInvoiceEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  invoice_number: string;

  @Column({ type: 'uuid', nullable: true })
  sales_order_id: string | null;

  @Column({ type: 'uuid' })
  shop_id: string;

  @Column({ type: 'date' })
  invoice_date: string;

  @Column({ type: 'date' })
  due_date: string;

  @Column({ type: 'varchar', length: 16, default: 'CASH' })
  sale_type: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  gross_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  paid_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  credited_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  outstanding_amount_lkr: string;

  @Column({ type: 'varchar', length: 32, default: 'OPEN' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  created_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  reversed_by: string | null;

  @Column({ type: 'text', nullable: true })
  reversal_reason: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => ShopEntity)
  @JoinColumn({ name: 'shop_id' })
  shop: ShopEntity;
}

@Entity('deliveries')
@Index(['company_id', 'delivery_number'], { unique: true })
export class DeliveryEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  delivery_number: string;

  @Column({ type: 'uuid' })
  sales_order_id: string;

  @Column({ type: 'uuid' })
  shop_id: string;

  @Column({ type: 'varchar', length: 48 })
  vehicle_number: string;

  @Column({ type: 'varchar', length: 150 })
  driver_name: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  route_name: string | null;

  @Column({ type: 'date' })
  dispatch_date: string;

  @Column({ type: 'varchar', length: 32, default: 'DISPATCHED' })
  status: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  pod_receiver_name: string | null;

  @Column({ type: 'timestamp', nullable: true })
  pod_received_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}

@Entity('shop_returns')
@Index(['company_id', 'return_number'], { unique: true })
@Index(['company_id', 'credit_note_number'], { unique: true })
export class ShopReturnEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  mill_id: string;

  @Column({ type: 'varchar', length: 32 })
  return_number: string;

  @Column({ type: 'uuid' })
  shop_id: string;

  @Column({ type: 'uuid' })
  original_invoice_id: string;

  @Column({ type: 'date' })
  return_date: string;

  @Column({ type: 'int' })
  returned_qty_bags: number;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  valuation_amount_lkr: string;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'varchar', length: 32, default: 'REQUESTED' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  submitted_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  authorized_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  qc_inspected_by: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  qc_disposition: string | null;

  @Column({ type: 'text', nullable: true })
  qc_notes: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  credit_note_number: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  credit_note_amount_lkr: string | null;

  @Column({ type: 'uuid', nullable: true })
  credit_note_approved_by: string | null;

  @Column({ type: 'uuid', nullable: true })
  fresh_invoice_id: string | null;

  @ManyToOne(() => ShopEntity)
  @JoinColumn({ name: 'shop_id' })
  shop: ShopEntity;
}

@Entity('customer_receipts')
@Index(['company_id', 'receipt_number'], { unique: true })
@Index(['company_id', 'shop_id', 'status'])
export class CustomerReceiptEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'varchar', length: 32 })
  receipt_number: string;

  @Column({ type: 'uuid' })
  shop_id: string;

  @Column({ type: 'date' })
  receipt_date: string;

  @Column({ type: 'varchar', length: 32, default: 'CASH' })
  payment_method: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  allocated_amount_lkr: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  unallocated_amount_lkr: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  cheque_number: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  bank_name: string | null;

  @Column({ type: 'varchar', length: 32, default: 'POSTED' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  collected_by: string | null;

  @Column({ type: 'text', nullable: true })
  bounced_reason: string | null;

  @Column({ type: 'uuid', nullable: true })
  bounced_by: string | null;

  @Column({ type: 'timestamp', nullable: true })
  bounced_at: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(() => ShopEntity)
  @JoinColumn({ name: 'shop_id' })
  shop: ShopEntity;
}

@Entity('customer_receipt_allocations')
@Index(['receipt_id'])
@Index(['invoice_id'])
export class CustomerReceiptAllocationEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  company_id: string;

  @Column({ type: 'uuid' })
  receipt_id: string;

  @Column({ type: 'uuid' })
  invoice_id: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  allocated_amount_lkr: string;

  @Column({ type: 'uuid', nullable: true })
  allocated_by: string | null;
}
