import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { FarmerSettlementService } from './farmer-settlement.service.js';
import {
  FarmerPaymentAllocationEntity,
  FarmerPaymentEntity,
} from './entities/farmer-settlement.entity.js';
import { PaddyPurchaseEntity } from '../procurement/entities/procurement.entity.js';

function createSettlementService(options?: {
  payment?: any;
  purchase?: any;
  existingAllocs?: any[];
  ledgerPurchases?: any[];
  ledgerPayments?: any[];
}) {
  const paymentRepo = {
    findOne: vi.fn().mockResolvedValue(options?.payment ?? null),
    find: vi.fn().mockResolvedValue(options?.ledgerPayments ?? []),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'pay-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const allocRepo = {
    find: vi.fn().mockResolvedValue(options?.existingAllocs ?? []),
    create: vi.fn((v) => ({ id: 'alloc-1', ...v })),
    save: vi.fn(async (v) => v),
    softRemove: vi.fn().mockResolvedValue(undefined),
  };
  const farmerRepo = {
    findOne: vi.fn().mockResolvedValue({
      id: 'farmer-1',
      company_id: 'comp-1',
      farmer_code: 'FRM-00001',
      full_name: 'Nimal Bandara',
      phone: '0771234567',
    }),
  };
  const purchaseRepo = {
    findOne: vi.fn().mockResolvedValue(options?.purchase ?? null),
    find: vi.fn().mockResolvedValue(options?.ledgerPurchases ?? []),
  };
  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };

  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({
        getRepository: (entity: any) => {
          if (entity === FarmerPaymentEntity) return paymentRepo;
          if (entity === PaddyPurchaseEntity) return purchaseRepo;
          if (entity === FarmerPaymentAllocationEntity) return allocRepo;
          return paymentRepo;
        },
      }),
    ),
  };

  return {
    service: new FarmerSettlementService(
      paymentRepo as never,
      allocRepo as never,
      farmerRepo as never,
      purchaseRepo as never,
      auditService as never,
      dataSource as never,
    ),
    paymentRepo,
    allocRepo,
  };
}

describe('FarmerSettlementService (M16)', () => {
  it('blocks self-approval on farmer payment (segregation of duties)', async () => {
    const { service } = createSettlementService({
      payment: {
        id: 'pay-1',
        company_id: 'comp-1',
        status: 'PENDING_APPROVAL',
        submitted_by: 'user-1',
      },
    });

    await expect(
      service.approvePayment('pay-1', 'comp-1', 'user-1', 'self ok'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allocates partial payment against approved purchase and rejects over-allocation', async () => {
    const payment: any = {
      id: 'pay-1',
      company_id: 'comp-1',
      farmer_id: 'farmer-1',
      status: 'APPROVED',
      amount_lkr: '50000.00',
      allocated_amount_lkr: '0.00',
      unallocated_amount_lkr: '50000.00',
    };
    const purchase: any = {
      id: 'pur-1',
      company_id: 'comp-1',
      farmer_id: 'farmer-1',
      status: 'APPROVED',
      net_payable_lkr: '48000.00',
    };

    const { service } = createSettlementService({
      payment,
      purchase,
      existingAllocs: [],
    });

    // Attempting to allocate 49,000 against a 48,000 purchase must fail
    await expect(
      service.allocatePayment('pay-1', 'comp-1', 'user-2', {
        purchase_id: 'pur-1',
        allocated_amount_lkr: 49000,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    // Valid 48,000 allocation leaves 2,000 unallocated on the payment
    const alloc = await service.allocatePayment('pay-1', 'comp-1', 'user-2', {
      purchase_id: 'pur-1',
      allocated_amount_lkr: 48000,
    });
    expect(alloc.allocated_amount_lkr).toBe('48000.00');
    expect(payment.allocated_amount_lkr).toBe('48000.00');
    expect(payment.unallocated_amount_lkr).toBe('2000.00');
  });

  it('reconciles farmer ledger accurately from approved purchases and payments', async () => {
    const { service } = createSettlementService({
      ledgerPurchases: [
        {
          id: 'pur-1',
          purchase_number: 'PUR-00001',
          purchase_date: '2026-12-01',
          payable_weight_kg: '1000.00',
          net_payable_lkr: '120000.00',
        },
      ],
      ledgerPayments: [
        {
          id: 'pay-1',
          payment_number: 'FPM-00001',
          payment_date: '2026-12-02',
          payment_type: 'ADVANCE',
          amount_lkr: '20000.00',
        },
        {
          id: 'pay-2',
          payment_number: 'FPM-00002',
          payment_date: '2026-12-05',
          payment_type: 'SETTLEMENT',
          amount_lkr: '50000.00',
        },
      ],
      existingAllocs: [{ purchase_id: 'pur-1', allocated_amount_lkr: '50000.00' }],
    });

    const ledger = await service.getFarmerLedger('comp-1', 'farmer-1');
    expect(ledger.summary.total_approved_purchases_lkr).toBe(120000);
    expect(ledger.summary.total_advances_lkr).toBe(20000);
    expect(ledger.summary.total_paid_settlements_lkr).toBe(50000);
    expect(ledger.summary.net_outstanding_payable_lkr).toBe(50000);
    expect(ledger.ledger[ledger.ledger.length - 1].running_balance_lkr).toBe(50000);
  });
});
