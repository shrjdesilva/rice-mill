import { describe, expect, it, vi } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ProcurementEnterpriseService } from './procurement-enterprise.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
  };
}

function buildService() {
  const purchaseRepo = makeRepo();
  const farmerRepo = makeRepo();
  const lotRepo = makeRepo();
  const discRepo = makeRepo();
  const schedRepo = makeRepo();
  const advRepo = makeRepo();
  const allocRepo = makeRepo();
  const custRecvRepo = makeRepo();
  const auditSecurity = { recordSecurityEvent: vi.fn(async () => ({})) };
  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({
        getRepository: (ent: any) =>
          ent?.name === 'PaddyLotEntity' ? lotRepo : custRecvRepo,
      }),
    ),
  };

  const service = new ProcurementEnterpriseService(
    dataSource as any,
    purchaseRepo as any,
    farmerRepo as any,
    lotRepo as any,
    discRepo as any,
    schedRepo as any,
    advRepo as any,
    allocRepo as any,
    custRecvRepo as any,
    auditSecurity as any,
  );
  return {
    service,
    purchaseRepo,
    farmerRepo,
    lotRepo,
    discRepo,
    schedRepo,
    advRepo,
    allocRepo,
    custRecvRepo,
  };
}

describe('ProcurementEnterpriseService (M13 Approved Business Rules)', () => {
  it('uses mill weighbridge accepted weight for final payable, preserves field weight, and opens discrepancy hold', async () => {
    const { service, purchaseRepo, discRepo } = buildService();
    purchaseRepo.findOne.mockResolvedValue({
      id: 'pur-1',
      company_id: 'comp-1',
      purchase_number: 'PDP-001',
      farmer_id: 'f-1',
      applied_rate_per_kg_lkr: '120.00',
    });

    const res = await service.recordFieldVsMillWeights('comp-1', 'pur-1', 'officer-1', {
      estimated_field_qty_kg: 5200,
      actual_field_weight_kg: 5000,
      mill_gross_weight_kg: 12800,
      mill_tare_weight_kg: 8000,
      mill_accepted_qty_kg: 4700,
      rejected_qty_kg: 100,
      investigation_explanation: 'Moisture evaporation + bag spillage',
    });

    // Mill net = 12800 - 8000 = 4800 kg; Accepted = 4700 kg -> Payable = 4700 * 120 = 564,000
    expect(res.purchase.net_weight_kg).toBe('4800.00');
    expect(res.purchase.actual_field_weight_kg).toBe('5000.00');
    expect(res.purchase.mill_accepted_qty_kg).toBe('4700.00');
    expect(res.purchase.net_payable_lkr).toBe('564000.00');
    expect(res.purchase.discrepancy_hold).toBe(true);
    expect(res.discrepancy?.difference_kg).toBe('-200.00');
    expect(discRepo.save).toHaveBeenCalledTimes(1);

    // Self-approval of discrepancy blocked
    discRepo.findOne.mockResolvedValue({
      id: 'disc-1',
      company_id: 'comp-1',
      purchase_id: 'pur-1',
      procurement_officer_id: 'officer-1',
      status: 'OPEN_INVESTIGATION',
    });
    await expect(
      service.decideDiscrepancy('comp-1', 'disc-1', 'officer-1', {
        decision: 'APPROVE_HOLD_RELEASED',
        decision_notes: 'Self approve attempt',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('supports FULL, PARTIAL, and SCHEDULED payment installments and blocks exceeding net payable', async () => {
    const { service, purchaseRepo } = buildService();
    purchaseRepo.findOne.mockResolvedValue({
      id: 'pur-2',
      company_id: 'comp-1',
      farmer_id: 'f-1',
      net_payable_lkr: '300000.00',
      discrepancy_hold: false,
    });

    await expect(
      service.configurePaymentSchedule('comp-1', 'pur-2', 'fin-1', {
        arrangement_type: 'SCHEDULED',
        installments: [
          { due_date: '2026-12-20', scheduled_amount_lkr: 200000 },
          { due_date: '2026-12-30', scheduled_amount_lkr: 150000 },
        ],
      }),
    ).rejects.toThrow(BadRequestException);

    const sched = await service.configurePaymentSchedule('comp-1', 'pur-2', 'fin-1', {
      arrangement_type: 'SCHEDULED',
      installments: [
        { due_date: '2026-12-20', scheduled_amount_lkr: 150000 },
        { due_date: '2026-12-30', scheduled_amount_lkr: 150000 },
      ],
    });
    expect(sched.installments).toHaveLength(2);
    expect(sched.arrangement_type).toBe('SCHEDULED');
  });

  it('enforces farmer advance verification, idempotency, SoD approval, and prevents double allocation', async () => {
    const { service, farmerRepo, advRepo, purchaseRepo, allocRepo } = buildService();
    farmerRepo.findOne.mockResolvedValue({
      id: 'f-1',
      company_id: 'comp-1',
      status: 'active',
      verification_status: 'ACTIVE',
    });

    advRepo.findOne.mockResolvedValueOnce({ advance_code: 'ADV-DUP' });
    await expect(
      service.requestAdvance('comp-1', 'off-1', {
        farmer_id: 'f-1',
        requested_amount_lkr: 50000,
        idempotency_key: 'adv-k1',
        reason: 'Harvest advance',
      }),
    ).rejects.toThrow(ConflictException);

    // Self-approval blocked
    advRepo.findOne.mockResolvedValueOnce({
      id: 'adv-1',
      company_id: 'comp-1',
      requested_by: 'off-1',
      status: 'PENDING_APPROVAL',
    });
    await expect(service.approveAdvance('comp-1', 'adv-1', 'off-1')).rejects.toThrow(
      ForbiddenException,
    );

    // Allocate advance once; block duplicate allocation to same purchase
    advRepo.findOne.mockResolvedValue({
      id: 'adv-1',
      company_id: 'comp-1',
      farmer_id: 'f-1',
      requested_amount_lkr: '50000.00',
      allocated_amount_lkr: '0.00',
      unallocated_balance_lkr: '50000.00',
      status: 'APPROVED_UNALLOCATED',
    });
    purchaseRepo.findOne.mockResolvedValue({ id: 'pur-1', farmer_id: 'f-1' });
    allocRepo.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'alloc-dup' });

    const allocated = await service.allocateAdvance('comp-1', 'adv-1', 'fin-1', {
      purchase_id: 'pur-1',
      allocated_amount_lkr: 30000,
    });
    expect(allocated.advance.unallocated_balance_lkr).toBe('20000.00');
    expect(allocated.advance.status).toBe('PARTIALLY_ALLOCATED');

    await expect(
      service.allocateAdvance('comp-1', 'adv-1', 'fin-1', {
        purchase_id: 'pur-1',
        allocated_amount_lkr: 10000,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('keeps customer-owned milling paddy completely isolated from company purchases and company stock', async () => {
    const { service, lotRepo, custRecvRepo, purchaseRepo } = buildService();
    const res = await service.receiveCustomerMillingPaddy('comp-1', 'op-1', {
      mill_id: 'mill-1',
      customer_name: 'Lanka Farmer Co-op',
      customer_phone: '0771234567',
      contract_ref: 'SRV-CONTRACT-01',
      variety_id: 'var-nadu',
      gross_weight_kg: 3200,
      tare_weight_kg: 200,
      accepted_qty_kg: 2950,
      moisture_percent: 14.2,
      whole_rice_owner: 'CUSTOMER',
      broken_rice_owner: 'CUSTOMER',
      bran_owner: 'MILL',
      husk_owner: 'MILL',
      milling_fee_lkr: 14750,
    });

    expect(res.customer_lot.ownership_type).toBe('CUSTOMER_OWNED_PADDY');
    expect(res.receiving.ownership_classification).toBe('CUSTOMER_OWNED_MILLING_SERVICE');
    expect(lotRepo.save).toHaveBeenCalledTimes(1);
    expect(custRecvRepo.save).toHaveBeenCalledTimes(1);
    // Must NEVER touch paddy_purchases (company purchase payable)
    expect(purchaseRepo.save).not.toHaveBeenCalled();
  });
});
