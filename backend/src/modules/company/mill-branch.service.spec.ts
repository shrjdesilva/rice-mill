import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { MillBranchService, SUGGESTED_MILL_DEPARTMENTS } from './mill-branch.service.js';

function createMockRepo() {
  return {
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    count: vi.fn(async () => 0),
    create: vi.fn((d: any) => ({ ...d })),
    save: vi.fn(async (d: any) => ({ id: d.id || 'mock-id', ...d })),
  };
}

describe('MillBranchService (M02 – Mill & Branch Management)', () => {
  let service: MillBranchService;
  let auditService: { logAction: ReturnType<typeof vi.fn> };
  let companyRepo: ReturnType<typeof createMockRepo>;
  let millRepo: ReturnType<typeof createMockRepo>;
  let branchRepo: ReturnType<typeof createMockRepo>;
  let warehouseRepo: ReturnType<typeof createMockRepo>;
  let capacityRepo: ReturnType<typeof createMockRepo>;
  let infraRepo: ReturnType<typeof createMockRepo>;
  let scheduleRepo: ReturnType<typeof createMockRepo>;
  let deptRepo: ReturnType<typeof createMockRepo>;
  let assignmentRepo: ReturnType<typeof createMockRepo>;
  let configRepo: ReturnType<typeof createMockRepo>;
  let statusHistoryRepo: ReturnType<typeof createMockRepo>;
  let shutdownRepo: ReturnType<typeof createMockRepo>;
  let transferRepo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    auditService = { logAction: vi.fn(async () => ({})) };
    companyRepo = createMockRepo();
    millRepo = createMockRepo();
    branchRepo = createMockRepo();
    warehouseRepo = createMockRepo();
    capacityRepo = createMockRepo();
    infraRepo = createMockRepo();
    scheduleRepo = createMockRepo();
    deptRepo = createMockRepo();
    assignmentRepo = createMockRepo();
    configRepo = createMockRepo();
    statusHistoryRepo = createMockRepo();
    shutdownRepo = createMockRepo();
    transferRepo = createMockRepo();

    service = new MillBranchService(
      auditService as any,
      companyRepo as any,
      millRepo as any,
      branchRepo as any,
      warehouseRepo as any,
      capacityRepo as any,
      infraRepo as any,
      scheduleRepo as any,
      deptRepo as any,
      assignmentRepo as any,
      configRepo as any,
      statusHistoryRepo as any,
      shutdownRepo as any,
      transferRepo as any,
    );
  });

  it('registers mill under valid company with unique MIL code and blocks duplicate codes', async () => {
    companyRepo.findOne.mockResolvedValue({ id: 'comp-1', name: 'Test Co' });
    millRepo.count.mockResolvedValue(0);

    const created = await service.registerMill(
      { company_id: 'comp-1', name: 'Anuradhapura Mill', mill_type: 'COMMERCIAL_MILL' },
      'user-1',
    );
    expect(created.mill_code).toBe('MIL-00001');
    expect(created.status).toBe('DRAFT');

    millRepo.findOne.mockResolvedValueOnce(created);
    await expect(
      service.registerMill(
        { company_id: 'comp-1', mill_code: 'MIL-00001', name: 'Duplicate Mill' },
        'user-1',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('seeds all 14 suggested Sri Lankan rice mill departments independently per mill', async () => {
    millRepo.findOne.mockResolvedValue({ id: 'mill-1', company_id: 'comp-1' });
    await service.seedMillDepartments('comp-1', 'mill-1');
    expect(deptRepo.save).toHaveBeenCalledTimes(SUGGESTED_MILL_DEPARTMENTS.length);
  });

  it('requires end_date for temporary employee location assignments', async () => {
    await expect(
      service.createLocationAssignment(
        'comp-1',
        {
          employee_id: 'emp-1',
          mill_id: 'mill-1',
          assignment_type: 'TEMPORARY',
          start_date: '2026-12-15',
        },
        'user-1',
      ),
    ).rejects.toThrow(BadRequestException);

    const assigned = await service.createLocationAssignment(
      'comp-1',
      {
        employee_id: 'emp-1',
        mill_id: 'mill-1',
        assignment_type: 'TEMPORARY',
        start_date: '2026-12-15',
        end_date: '2026-12-31',
      },
      'user-1',
    );
    expect(assigned.assignment_type).toBe('TEMPORARY');
  });

  it('records maintenance shutdown, reopens mill, and prevents reopening permanently closed mills', async () => {
    millRepo.findOne.mockResolvedValue({ id: 'mill-1', company_id: 'comp-1', status: 'ACTIVE' });
    const shut = await service.recordShutdown(
      'comp-1',
      'mill-1',
      {
        shutdown_type: 'MAINTENANCE_SHUTDOWN',
        reason: 'Boiler overhaul',
        start_date: '2026-12-20',
        planned_reopen_date: '2026-12-23',
        responsible_person: 'Chief Engineer',
      },
      'mgr-1',
    );
    expect(shut.mill.status).toBe('MAINTENANCE_SHUTDOWN');

    millRepo.findOne.mockResolvedValue({ id: 'mill-1', company_id: 'comp-1', status: 'MAINTENANCE_SHUTDOWN' });
    shutdownRepo.findOne.mockResolvedValue({ id: 'shut-1', status: 'OPEN' });
    const reopened = await service.reopenMill('comp-1', 'mill-1', 'Overhaul completed', 'mgr-1');
    expect(reopened.status).toBe('ACTIVE');

    millRepo.findOne.mockResolvedValue({ id: 'mill-1', company_id: 'comp-1', status: 'PERMANENTLY_CLOSED' });
    await expect(
      service.reopenMill('comp-1', 'mill-1', 'Try reopen closed', 'mgr-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces cross-company isolation, SoD approval, and discrepancy flagging on inter-mill transfers', async () => {
    // Cross-company destination rejected
    millRepo.findOne
      .mockResolvedValueOnce({ id: 'mill-1', company_id: 'comp-1' })
      .mockResolvedValueOnce(null);

    await expect(
      service.createTransfer(
        'comp-1',
        {
          transfer_type: 'INTER_MILL',
          source_mill_id: 'mill-1',
          dest_mill_id: 'mill-other-co',
          item_description: 'Keeri Samba Paddy',
          quantity_kg: 5000,
        },
        'user-1',
      ),
    ).rejects.toThrow(ForbiddenException);

    // Valid transfer + SoD approval + receipt discrepancy flagging
    millRepo.findOne
      .mockResolvedValueOnce({ id: 'mill-1', company_id: 'comp-1' })
      .mockResolvedValueOnce({ id: 'mill-2', company_id: 'comp-1' });
    const trf = await service.createTransfer(
      'comp-1',
      {
        transfer_type: 'INTER_MILL',
        source_mill_id: 'mill-1',
        dest_mill_id: 'mill-2',
        item_description: 'Keeri Samba Paddy',
        quantity_kg: 5000,
      },
      'user-1',
    );
    expect(trf.transfer_code).toBe('TRF-00001');

    transferRepo.findOne.mockResolvedValue(trf);
    await expect(service.approveTransfer('comp-1', trf.id, 'user-1')).rejects.toThrow(
      ForbiddenException,
    );

    const inTransit = await service.approveTransfer('comp-1', trf.id, 'user-2');
    expect(inTransit.status).toBe('IN_TRANSIT');

    const received = await service.receiveTransfer('comp-1', trf.id, { received_kg: 4950 }, 'user-3');
    expect(received.status).toBe('DISCREPANCY_FLAGGED');
    expect(received.discrepancy_kg).toBe('50.00');
  });
});
