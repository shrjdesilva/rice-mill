import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SalesCreditService } from './sales-credit.service.js';
import {
  CustomerReceiptAllocationEntity,
  CustomerReceiptEntity,
  SalesInvoiceEntity,
  ShopReturnEntity,
} from './entities/sales-credit.entity.js';

function createService(options?: {
  shop?: any;
  products?: any[];
  openInvoices?: any[];
  order?: any;
  ret?: any;
  invoiceById?: Record<string, any>;
  receipt?: any;
  allocations?: any[];
}) {
  const orderRepo = {
    findOne: vi.fn().mockResolvedValue(options?.order ?? null),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'so-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const invoiceRepo = {
    find: vi.fn().mockResolvedValue(options?.openInvoices ?? []),
    findOne: vi.fn(async (q: any) => {
      const id = q?.where?.id;
      if (id && options?.invoiceById?.[id]) return options.invoiceById[id];
      return null;
    }),
    save: vi.fn(async (v) => v),
  };
  const deliveryRepo = {};
  const returnRepo = {
    findOne: vi.fn().mockResolvedValue(options?.ret ?? null),
    count: vi.fn().mockResolvedValue(0),
    save: vi.fn(async (v) => v),
  };
  const receiptRepo = {
    findOne: vi.fn().mockResolvedValue(options?.receipt ?? null),
    save: vi.fn(async (v) => v),
  };
  const allocRepo = {
    find: vi.fn().mockResolvedValue(options?.allocations ?? []),
    create: vi.fn((v) => ({ id: 'alloc-1', ...v })),
    save: vi.fn(async (v) => v),
    softRemove: vi.fn().mockResolvedValue(undefined),
  };
  const shopRepo = {
    findOne: vi.fn().mockResolvedValue(options?.shop ?? null),
  };
  const productRepo = {
    findBy: vi.fn().mockResolvedValue(options?.products ?? []),
  };
  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };

  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({
        getRepository: (entity: any) => {
          if (entity === ShopReturnEntity) return returnRepo;
          if (entity === SalesInvoiceEntity) return invoiceRepo;
          if (entity === CustomerReceiptEntity) return receiptRepo;
          if (entity === CustomerReceiptAllocationEntity) return allocRepo;
          return orderRepo;
        },
      }),
    ),
  };

  return {
    service: new SalesCreditService(
      orderRepo as never,
      invoiceRepo as never,
      deliveryRepo as never,
      returnRepo as never,
      receiptRepo as never,
      allocRepo as never,
      shopRepo as never,
      productRepo as never,
      auditService as never,
      dataSource as never,
    ),
    allocRepo,
  };
}

describe('SalesCreditService (M31-M35)', () => {
  it('auto-suspends CREDIT order exceeding credit limit and blocks rep self-approval', async () => {
    const { service } = createService({
      shop: {
        id: 'shop-1',
        company_id: 'comp-1',
        approval_status: 'APPROVED',
        credit_status: 'ACTIVE',
        credit_limit_lkr: '100000.00',
        credit_expiry_date: '2027-12-31',
      },
      products: [
        { id: 'prod-1', sku_code: 'RICE-KS-05', name: 'Keeri Samba 5kg', wholesale_price_lkr: '1500.00' },
      ],
      openInvoices: [{ outstanding_amount_lkr: '80000.00' }],
    });

    // Order of 20 bags * 1500 = 30,000 + 80,000 existing = 110,000 > 100,000 limit
    const order = await service.createOrder('comp-1', 'rep-1', {
      mill_id: 'mill-1',
      shop_id: 'shop-1',
      order_date: '2026-12-14',
      sale_type: 'CREDIT',
      items: [{ product_id: 'prod-1', qty_bags: 20 }],
    });

    expect(order.status).toBe('SUSPENDED_CREDIT');
    expect(order.credit_exception_reason).toContain('exceeds credit limit');

    // Rep cannot self-approve their own credit exception
    const { service: approveSvc } = createService({ order });
    await expect(
      approveSvc.approveCreditException('so-1', 'comp-1', 'rep-1', 'self approve'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    // AGM (different user) approves exception -> CONFIRMED
    const released = await approveSvc.approveCreditException(
      'so-1',
      'comp-1',
      'agm-1',
      'Approved temporary exception',
    );
    expect(released.status).toBe('CONFIRMED');
  });

  it('issues separate credit note for quarantined return while preserving original gross invoice', async () => {
    const invoice: any = {
      id: 'inv-1',
      company_id: 'comp-1',
      gross_amount_lkr: '50000.00',
      paid_amount_lkr: '0.00',
      credited_amount_lkr: '0.00',
      outstanding_amount_lkr: '50000.00',
      status: 'OPEN',
    };
    const ret: any = {
      id: 'ret-1',
      company_id: 'comp-1',
      original_invoice_id: 'inv-1',
      status: 'QUARANTINED',
      submitted_by: 'rep-1',
    };

    const { service } = createService({ ret, invoiceById: { 'inv-1': invoice } });

    const credited = await service.inspectReturnAndIssueCreditNote('ret-1', 'comp-1', 'qc-mgr-1', {
      qc_disposition: 'QC_DOWNGRADED',
      qc_notes: 'Old shelf stock downgraded to feed grade',
      credit_note_amount_lkr: 10000,
    });

    expect(credited.status).toBe('CREDITED');
    expect(credited.credit_note_number).toBe('CN-00001');
    expect(invoice.gross_amount_lkr).toBe('50000.00'); // Gross preserved!
    expect(invoice.credited_amount_lkr).toBe('10000.00');
    expect(invoice.outstanding_amount_lkr).toBe('40000.00');
  });

  it('allocates single receipt across multiple invoices and reverses everything on bounced cheque', async () => {
    const inv1: any = {
      id: 'inv-1',
      company_id: 'comp-1',
      shop_id: 'shop-1',
      gross_amount_lkr: '48000.00',
      paid_amount_lkr: '0.00',
      credited_amount_lkr: '0.00',
      outstanding_amount_lkr: '48000.00',
      status: 'OPEN',
    };
    const inv2: any = {
      id: 'inv-2',
      company_id: 'comp-1',
      shop_id: 'shop-1',
      gross_amount_lkr: '36000.00',
      paid_amount_lkr: '0.00',
      credited_amount_lkr: '0.00',
      outstanding_amount_lkr: '36000.00',
      status: 'OPEN',
    };
    const receipt: any = {
      id: 'rcp-1',
      company_id: 'comp-1',
      shop_id: 'shop-1',
      payment_method: 'CHEQUE',
      amount_lkr: '50000.00',
      allocated_amount_lkr: '0.00',
      unallocated_amount_lkr: '50000.00',
      status: 'POSTED',
    };

    const { service } = createService({
      receipt,
      invoiceById: { 'inv-1': inv1, 'inv-2': inv2 },
      allocations: [
        { id: 'a1', invoice_id: 'inv-1', allocated_amount_lkr: '48000.00' },
        { id: 'a2', invoice_id: 'inv-2', allocated_amount_lkr: '2000.00' },
      ],
    });

    await service.allocateReceipt('rcp-1', 'comp-1', 'acc-1', {
      invoice_id: 'inv-1',
      allocated_amount_lkr: 48000,
    });
    await service.allocateReceipt('rcp-1', 'comp-1', 'acc-1', {
      invoice_id: 'inv-2',
      allocated_amount_lkr: 2000,
    });

    expect(inv1.status).toBe('PAID');
    expect(inv1.outstanding_amount_lkr).toBe('0.00');
    expect(inv2.status).toBe('PARTIALLY_PAID');
    expect(inv2.outstanding_amount_lkr).toBe('34000.00');
    expect(receipt.unallocated_amount_lkr).toBe('0.00');

    // Now cheque bounces -> both invoices must be restored to full OPEN outstanding!
    const bounced = await service.bounceChequeReceipt(
      'rcp-1',
      'comp-1',
      'acc-mgr-1',
      'Insufficient funds - Bank return memo #992',
    );
    expect(bounced.status).toBe('BOUNCED_REVERSED');
    expect(inv1.status).toBe('OPEN');
    expect(inv1.outstanding_amount_lkr).toBe('48000.00');
    expect(inv2.status).toBe('OPEN');
    expect(inv2.outstanding_amount_lkr).toBe('36000.00');
  });
});
