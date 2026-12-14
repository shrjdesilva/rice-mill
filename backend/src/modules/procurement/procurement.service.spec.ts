import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ProcurementService } from './procurement.service.js';
import {
  MovementDirection,
  MovementType,
  OwnershipType,
  PaddyLotEntity,
  StockMovementEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import { PaddyPurchaseEntity } from './entities/procurement.entity.js';

function createProcurementService(options?: {
  ticket?: any;
  purchaseForApprove?: any;
}) {
  const emptyRepo = {
    find: vi.fn().mockResolvedValue([]),
    findOne: vi.fn().mockResolvedValue(null),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'rec-1', ...v })),
    save: vi.fn(async (v) => v),
  };

  const ticketRepository = {
    ...emptyRepo,
    findOne: vi.fn().mockResolvedValue(options?.ticket ?? null),
    create: vi.fn((v) => ({ id: 'wb-1', ...v })),
    save: vi.fn(async (v) => v),
  };

  const purchaseRepository = {
    ...emptyRepo,
    create: vi.fn((v) => ({ id: 'pur-1', ...v })),
    save: vi.fn(async (v) => v),
  };

  const farmerRepository = {
    findOne: vi.fn().mockResolvedValue({
      id: 'farmer-1',
      company_id: 'comp-1',
      farmer_code: 'FRM-00001',
      full_name: 'Nimal Bandara',
      district: 'Polonnaruwa',
    }),
  };

  const varietyRepository = {
    findOne: vi.fn().mockResolvedValue({
      id: 'var-1',
      company_id: 'comp-1',
      name: 'Keeri Samba',
    }),
  };

  const pricingService = {
    calculatePrice: vi.fn().mockResolvedValue({
      price_rule_id: 'rule-1',
      base_price_per_kg_lkr: 120,
      applied_rate_per_kg_lkr: 120,
      deduction_weight_kg: 40,
      payable_weight_kg: 960,
      gross_value_lkr: 120000,
      net_payable_lkr: 115200,
    }),
  };

  const auditService = {
    logAction: vi.fn().mockResolvedValue(undefined),
  };

  const lotRepo = {
    create: vi.fn((v) => ({ id: 'lot-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const movementRepo = {
    create: vi.fn((v) => ({ id: 'mov-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const txPurchaseRepo = {
    findOne: vi.fn().mockResolvedValue(options?.purchaseForApprove ?? null),
    save: vi.fn(async (v) => v),
  };

  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({
        getRepository: (entity: any) => {
          if (entity === PaddyPurchaseEntity) return txPurchaseRepo;
          if (entity === PaddyLotEntity) return lotRepo;
          if (entity === StockMovementEntity) return movementRepo;
          return emptyRepo;
        },
      }),
    ),
  };

  return {
    service: new ProcurementService(
      emptyRepo as never,
      emptyRepo as never,
      emptyRepo as never,
      emptyRepo as never,
      ticketRepository as never,
      purchaseRepository as never,
      farmerRepository as never,
      varietyRepository as never,
      pricingService as never,
      auditService as never,
      dataSource as never,
    ),
    lotRepo,
    movementRepo,
    auditService,
  };
}

describe('ProcurementService (M13-M15)', () => {
  it('computes Net = Gross - Tare on weighbridge ticket and rejects Tare >= Gross', async () => {
    const { service } = createProcurementService();

    const ticket = await service.createWeighbridgeTicket('comp-1', 'user-1', {
      mill_id: 'mill-1',
      vehicle_number: 'WP-LA-1234',
      gross_weight_kg: 5200,
      tare_weight_kg: 2100,
    });
    expect(ticket.ticket_number).toBe('WB-00001');
    expect(ticket.net_weight_kg).toBe('3100.00');
    expect(ticket.status).toBe('COMPLETED');

    await expect(
      service.createWeighbridgeTicket('comp-1', 'user-1', {
        mill_id: 'mill-1',
        vehicle_number: 'WP-LA-1234',
        gross_weight_kg: 2000,
        tare_weight_kg: 2100,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('prevents editing completed weighbridge tickets (immutability)', async () => {
    const { service } = createProcurementService({
      ticket: {
        id: 'wb-1',
        company_id: 'comp-1',
        gross_weight_kg: '5200.00',
        status: 'COMPLETED',
      },
    });

    await expect(
      service.completeTicketTare('wb-1', 'comp-1', 'user-1', { tare_weight_kg: 2000 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('blocks self-approval on paddy purchase (segregation of duties)', async () => {
    const { service } = createProcurementService({
      purchaseForApprove: {
        id: 'pur-1',
        company_id: 'comp-1',
        mill_id: 'mill-1',
        purchase_number: 'PUR-00001',
        status: 'SUBMITTED',
        submitted_by: 'user-1',
      },
    });

    await expect(
      service.approvePurchase('pur-1', 'comp-1', 'user-1', 'Self approve'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('approves purchase for separate approver and atomically posts COMPANY_OWNED_PADDY lot + RECEIPT movement', async () => {
    const { service, lotRepo, movementRepo } = createProcurementService({
      purchaseForApprove: {
        id: 'pur-1',
        company_id: 'comp-1',
        mill_id: 'mill-1',
        purchase_number: 'PUR-00001',
        procurement_mode: 'MILL_GATE',
        farmer_id: 'farmer-1',
        farmer: { farmer_code: 'FRM-00001', full_name: 'Nimal Bandara' },
        variety: { name: 'Keeri Samba' },
        quality_grade: 'STANDARD',
        payable_weight_kg: '960.00',
        moisture_percent: '16.00',
        applied_rate_per_kg_lkr: '120.00',
        net_payable_lkr: '115200.00',
        target_warehouse: 'Main Paddy Warehouse',
        status: 'SUBMITTED',
        submitted_by: 'user-1',
      },
    });

    const approved = await service.approvePurchase(
      'pur-1',
      'comp-1',
      'user-2',
      'AGM verified & approved',
    );

    expect(approved.status).toBe('APPROVED');
    expect(approved.posted_paddy_lot_id).toBe('lot-1');
    expect(lotRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ownership_type: OwnershipType.COMPANY_OWNED_PADDY,
        quantity_received_kg: '960.00',
        unit_cost_lkr: '120.00',
      }),
    );
    expect(movementRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        movement_type: MovementType.RECEIPT,
        direction: MovementDirection.IN,
        quantity_kg: '960.00',
      }),
    );
  });
});
