import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { OperationsSupportService } from './operations-support.service.js';

function createService(options?: { po?: any; machine?: any; wo?: any }) {
  const supplierRepo = { count: vi.fn().mockResolvedValue(0), create: vi.fn((v) => v), save: vi.fn(async (v) => v) };
  const poRepo = {
    findOne: vi.fn().mockResolvedValue(options?.po ?? null),
    save: vi.fn(async (v) => v),
  };
  const machineRepo = {
    findOne: vi.fn().mockResolvedValue(options?.machine ?? null),
    save: vi.fn(async (v) => v),
  };
  const woRepo = {
    findOne: vi.fn().mockResolvedValue(options?.wo ?? null),
    count: vi.fn().mockResolvedValue(0),
    create: vi.fn((v) => ({ id: 'wo-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const utilityRepo = {
    create: vi.fn((v) => ({ id: 'util-1', ...v })),
    save: vi.fn(async (v) => v),
  };
  const auditService = { logAction: vi.fn().mockResolvedValue(undefined) };

  return {
    service: new OperationsSupportService(
      supplierRepo as never,
      poRepo as never,
      machineRepo as never,
      woRepo as never,
      utilityRepo as never,
      auditService as never,
    ),
  };
}

describe('OperationsSupportService (M17, M26, M27)', () => {
  it('enforces PO SoD and flags 3-way match variances', async () => {
    const po: any = {
      id: 'po-1',
      company_id: 'comp-1',
      total_amount_lkr: '50000.00',
      status: 'PENDING_APPROVAL',
      submitted_by: 'u1',
    };
    const { service } = createService({ po });

    await expect(service.approvePurchaseOrder('po-1', 'comp-1', 'u1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    await service.approvePurchaseOrder('po-1', 'comp-1', 'u2');
    expect(po.status).toBe('APPROVED');

    // Mismatch between PO (50k), GRN (48k), Invoice (50k) -> VARIANCE_FLAGGED
    const flagged = await service.recordThreeWayMatch('po-1', 'comp-1', 'acc-1', {
      grn_received_amount_lkr: 48000,
      invoiced_amount_lkr: 50000,
    });
    expect(flagged.three_way_match_status).toBe('VARIANCE_FLAGGED');

    // Exact match -> MATCHED & INVOICED
    const matched = await service.recordThreeWayMatch('po-1', 'comp-1', 'acc-1', {
      grn_received_amount_lkr: 50000,
      invoiced_amount_lkr: 50000,
    });
    expect(matched.three_way_match_status).toBe('MATCHED');
    expect(matched.status).toBe('INVOICED');
  });

  it('transitions machine status to BREAKDOWN on work order and restores OPERATIONAL on completion', async () => {
    const machine: any = { id: 'm1', company_id: 'comp-1', status: 'OPERATIONAL' };
    const { service } = createService({ machine });

    const wo = await service.createWorkOrder('comp-1', 'eng-1', {
      mill_id: 'mill-1',
      machine_id: 'm1',
      maintenance_type: 'BREAKDOWN',
      reported_date: '2026-12-14',
    });
    expect(machine.status).toBe('BREAKDOWN');

    const { service: completeSvc } = createService({ wo: { ...wo, machine } });
    const done = await completeSvc.completeWorkOrder('wo-1', 'comp-1', 'eng-1', {
      downtime_hours: 4.5,
      spare_parts_cost_lkr: 12000,
      labour_cost_lkr: 3500,
    });
    expect(done.total_cost_lkr).toBe('15500.00');
    expect(machine.status).toBe('OPERATIONAL');
  });

  it('computes utility consumption from meter readings and total cost accurately', async () => {
    const { service } = createService();

    const log = await service.recordUtilityLog('comp-1', 'op-1', {
      mill_id: 'mill-1',
      log_date: '2026-12-14',
      utility_type: 'ELECTRICITY',
      meter_reading_start: 10500,
      meter_reading_end: 10850,
      unit_of_measure: 'kWh',
      unit_rate_lkr: 42.5,
    });

    expect(log.consumption_units).toBe('350.00');
    expect(log.total_cost_lkr).toBe('14875.00');
  });
});
