import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { HrExtendedService } from './hr-extended.service.js';

function createMockRepo() {
  return {
    find: vi.fn(async () => []),
    findOneBy: vi.fn(async () => null),
    count: vi.fn(async () => 0),
    create: vi.fn((d: any) => ({ ...d })),
    save: vi.fn(async (d: any) => ({ id: d.id || 'mock-id', ...d })),
  };
}

describe('HrExtendedService (M04 – Advances, Loans, Performance & Documents)', () => {
  let service: HrExtendedService;
  let advanceRepo: ReturnType<typeof createMockRepo>;
  let loanRepo: ReturnType<typeof createMockRepo>;
  let perfRepo: ReturnType<typeof createMockRepo>;
  let docRepo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    advanceRepo = createMockRepo();
    loanRepo = createMockRepo();
    perfRepo = createMockRepo();
    docRepo = createMockRepo();
    service = new HrExtendedService(
      advanceRepo as any,
      loanRepo as any,
      perfRepo as any,
      docRepo as any,
    );
  });

  it('enforces SoD on employee salary advance approval', async () => {
    const adv = await service.createAdvance('comp-1', 'hr-1', {
      employee_id: 'emp-1',
      request_date: '2026-12-15',
      amount_lkr: 15000,
      reason: 'Festival advance',
    });
    expect(adv.advance_code).toBe('ADV-00001');

    advanceRepo.findOneBy.mockResolvedValue(adv);
    await expect(service.approveAdvance('comp-1', adv.id, 'hr-1')).rejects.toThrow(
      ForbiddenException,
    );

    const approved = await service.approveAdvance('comp-1', adv.id, 'mgr-2');
    expect(approved.status).toBe('APPROVED');
  });

  it('manages employee loan approval, repayment balance, and auto-closes at zero', async () => {
    const loan = await service.createLoan('comp-1', 'hr-1', {
      employee_id: 'emp-1',
      start_date: '2026-12-15',
      principal_lkr: 50000,
      monthly_installment_lkr: 10000,
      purpose: 'Medical support',
    });
    expect(loan.loan_code).toBe('LON-00001');

    loanRepo.findOneBy.mockResolvedValue(loan);
    await expect(service.approveLoan('comp-1', loan.id, 'hr-1')).rejects.toThrow(ForbiddenException);

    const active = await service.approveLoan('comp-1', loan.id, 'mgr-2');
    expect(active.status).toBe('ACTIVE');

    loanRepo.findOneBy.mockResolvedValue(active);
    const closed = await service.recordLoanRepayment('comp-1', active.id, { repayment_lkr: 50000 });
    expect(closed.remaining_balance_lkr).toBe('0.00');
    expect(closed.status).toBe('CLOSED');
  });

  it('rejects unsupported MIME types for HR documents', async () => {
    await expect(
      service.uploadDocument('comp-1', 'hr-1', {
        employee_id: 'emp-1',
        category: 'NIC_COPY',
        title: 'Bad File',
        file_name: 'payload.exe',
        mime_type: 'application/x-msdownload',
        file_size_bytes: 5000,
        storage_ref: '/hr/bad.exe',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
