import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { WeighbridgeHardwareService } from './weighbridge-hardware.service.js';

function makeRepo() {
  return {
    create: vi.fn((x) => ({ id: 'id-1', ...x })),
    save: vi.fn(async (x) => ({ id: x.id ?? 'id-1', ...x })),
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    count: vi.fn(async () => 0),
  };
}

function buildService() {
  const deviceRepo = makeRepo();
  const ticketRepo = makeRepo();
  const connRepo = makeRepo();
  const diagRepo = makeRepo();
  const sessRepo = makeRepo();
  const calRepo = makeRepo();
  const syncRepo = makeRepo();
  const printRepo = makeRepo();
  const auditSecurity = { recordSecurityEvent: vi.fn(async () => ({})) };
  const dataSource = {
    transaction: vi.fn(async (cb: any) =>
      cb({
        getRepository: (ent: any) =>
          ent?.name === 'M14WeighingSessionEntity' ? sessRepo : ticketRepo,
      }),
    ),
  };

  const service = new WeighbridgeHardwareService(
    dataSource as any,
    deviceRepo as any,
    ticketRepo as any,
    connRepo as any,
    diagRepo as any,
    sessRepo as any,
    calRepo as any,
    syncRepo as any,
    printRepo as any,
    auditSecurity as any,
  );
  return { service, deviceRepo, ticketRepo, connRepo, diagRepo, sessRepo, calRepo, syncRepo };
}

describe('WeighbridgeHardwareService (M14 Weighbridge & XK315A Hardware)', () => {
  it('registers Windows connector with SHA-256 hashed token and unverified XK315A protocol status', async () => {
    const { service } = buildService();
    const res = await service.registerConnector('comp-1', 'admin-1', {
      mill_id: 'mill-1',
      connector_code: 'WIN-WB-01',
      host_name: 'MILL-WB-PC',
      com_port: 'COM3',
      baud_rate: 9600,
    });

    expect(res.connector.protocol_parser_version).toBe('UNVERIFIED_DIAGNOSTIC_V1');
    expect((res.connector as any).api_token_hash).toBeUndefined();
    expect(res.issued_connector_token_once).toHaveLength(48);
  });

  it('captures raw diagnostic samples without falsely claiming verified protocol', async () => {
    const { service } = buildService();
    const sample = await service.recordRawDiagnosticSample('comp-1', 'tech-1', {
      sample_label: 'KNOWN_TEST_LOAD',
      raw_text: 'ST,GS,+005000kg',
      raw_hex: '53542c47532c2b3030353030306b670d0a',
    });

    expect(sample.is_verified_protocol).toBe(false);
    expect(sample.parser_version).toBe('UNVERIFIED_DIAGNOSTIC_V1');
  });

  it('enforces MANUAL reason, calibration expiry checks, Gross - Tare = Net, and session immutability', async () => {
    const { service, deviceRepo, calRepo, sessRepo } = buildService();

    await expect(
      service.createSession('comp-1', 'op-1', {
        mill_id: 'mill-1',
        vehicle_number: 'WP-LA-1234',
        transaction_type: 'PADDY_PURCHASE',
        source_mode: 'MANUAL',
      }),
    ).rejects.toThrow(BadRequestException);

    // Expired calibration device blocked
    deviceRepo.findOne.mockResolvedValue({ id: 'dev-1', device_code: 'WB-1', status: 'active' });
    calRepo.findOne.mockResolvedValue({
      certificate_no: 'CAL-OLD',
      expiry_date: '2020-01-01',
    });
    await expect(
      service.createSession('comp-1', 'op-1', {
        mill_id: 'mill-1',
        device_id: 'dev-1',
        vehicle_number: 'WP-LA-1234',
        transaction_type: 'PADDY_PURCHASE',
        source_mode: 'ELECTRONIC',
      }),
    ).rejects.toThrow(BadRequestException);

    // Complete Gross -> Tare -> Net = Gross - Tare
    sessRepo.findOne.mockResolvedValue({
      id: 'sess-1',
      company_id: 'comp-1',
      mill_id: 'mill-1',
      session_number: 'WBS-1',
      vehicle_number: 'WP-LA-1234',
      transaction_type: 'PADDY_PURCHASE',
      gross_weight_kg: '12500.00',
      source_mode: 'ELECTRONIC',
      status: 'GROSS_CAPTURED',
    });
    const completed = await service.captureTareAndComplete('comp-1', 'sess-1', 'op-1', {
      weight_kg: 7500,
    });
    expect(completed.session.net_weight_kg).toBe('5000.00');
    expect(completed.ticket.status).toBe('COMPLETED');

    // Completed session cannot be overwritten by re-capturing gross
    sessRepo.findOne.mockResolvedValue({ id: 'sess-1', status: 'COMPLETED' });
    await expect(
      service.captureGross('comp-1', 'sess-1', 'op-1', { weight_kg: 13000 }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('deduplicates repeated offline SQLite sync events using event_idempotency_key', async () => {
    const { service, connRepo, syncRepo } = buildService();
    connRepo.findOne.mockResolvedValue({ id: 'conn-1', status: 'REGISTERED' });
    syncRepo.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'already-synced' });

    const res = await service.ingestOfflineSyncBatch('comp-1', {
      connector_id: 'conn-1',
      events: [
        {
          event_idempotency_key: 'evt-001',
          local_sequence: 1,
          raw_payload: '5354',
          event_timestamp: '2026-12-16T02:00:00Z',
        },
        {
          event_idempotency_key: 'evt-001',
          local_sequence: 1,
          raw_payload: '5354',
          event_timestamp: '2026-12-16T02:00:00Z',
        },
      ],
    });

    expect(res.synced).toBe(1);
    expect(res.duplicates_skipped).toBe(1);
  });
});
