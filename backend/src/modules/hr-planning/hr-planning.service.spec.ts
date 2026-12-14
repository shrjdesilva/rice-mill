import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { HrPlanningService } from './hr-planning.service.js';

function createMockRepo() {
  return {
    find: vi.fn(),
    findOneBy: vi.fn(),
    count: vi.fn(),
    create: vi.fn((data: any) => ({ ...data })),
    save: vi.fn(async (data: any) => ({ id: data.id || 'mock-id', ...data })),
  };
}

describe('HrPlanningService (Phase 10: M04 HR/Payroll & M21 Production Planning)', () => {
  let service: HrPlanningService;
  let attendanceRepo: ReturnType<typeof createMockRepo>;
  let leaveRepo: ReturnType<typeof createMockRepo>;
  let payrollRepo: ReturnType<typeof createMockRepo>;
  let scheduleRepo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    attendanceRepo = createMockRepo();
    leaveRepo = createMockRepo();
    payrollRepo = createMockRepo();
    scheduleRepo = createMockRepo();
    service = new HrPlanningService(
      attendanceRepo as any,
      leaveRepo as any,
      payrollRepo as any,
      scheduleRepo as any,
    );
  });

  it('rejects leave request when end_date is earlier than start_date', async () => {
    await expect(
      service.createLeaveRequest('comp-1', 'user-1', {
        employee_id: 'emp-1',
        leave_type: 'ANNUAL',
        start_date: '2026-12-20',
        end_date: '2026-12-18',
        days_requested: 2,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks self-approval on leave requests (SoD)', async () => {
    leaveRepo.findOneBy.mockResolvedValue({
      id: 'leave-1',
      company_id: 'comp-1',
      status: 'PENDING_APPROVAL',
      submitted_by: 'user-1',
    });

    await expect(
      service.approveLeaveRequest('comp-1', 'leave-1', 'user-1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('computes payroll net pay accurately and rejects negative net pay', async () => {
    payrollRepo.count.mockResolvedValue(4);
    const run = await service.createPayrollRun('comp-1', 'user-1', {
      pay_period: '2026-12',
      employee_id: 'emp-1',
      basic_salary_lkr: 65000,
      overtime_pay_lkr: 8500,
      allowances_lkr: 5000,
      advance_deduction_lkr: 10000,
      loan_deduction_lkr: 3500,
      other_deductions_lkr: 1000,
    });
    expect(run.payroll_code).toBe('PAY-00005');
    expect(run.net_pay_lkr).toBe('64000.00');
    expect(run.status).toBe('PENDING_APPROVAL');

    await expect(
      service.createPayrollRun('comp-1', 'user-1', {
        pay_period: '2026-12',
        employee_id: 'emp-1',
        basic_salary_lkr: 20000,
        advance_deduction_lkr: 25000,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces SoD on payroll approval and requires APPROVED status before marking PAID', async () => {
    payrollRepo.findOneBy.mockResolvedValue({
      id: 'pay-1',
      company_id: 'comp-1',
      status: 'PENDING_APPROVAL',
      submitted_by: 'user-1',
    });

    await expect(
      service.approvePayrollRun('comp-1', 'pay-1', 'user-1'),
    ).rejects.toThrow(ForbiddenException);

    await expect(service.markPayrollPaid('comp-1', 'pay-1')).rejects.toThrow(
      BadRequestException,
    );

    const approved = await service.approvePayrollRun('comp-1', 'pay-1', 'user-2');
    expect(approved.status).toBe('APPROVED');
    expect(approved.approved_by).toBe('user-2');
  });

  it('creates M21 production schedule using 60% default planning benchmark and computes actual variance', async () => {
    scheduleRepo.count.mockResolvedValue(0);
    const schedule = await service.createSchedule('comp-1', 'user-1', {
      mill_id: 'mill-1',
      schedule_date: '2026-12-15',
      paddy_variety: 'Keeri Samba',
      planned_input_kg: 10000,
      priority: 'HIGH',
    });

    expect(schedule.schedule_code).toBe('SCH-00001');
    expect(schedule.benchmark_yield_percent).toBe('60.00');
    expect(schedule.planned_output_kg).toBe('6000.00');

    scheduleRepo.findOneBy.mockResolvedValue({ ...schedule, id: 'sch-1' });
    const completed = await service.completeSchedule('comp-1', 'sch-1', {
      actual_output_kg: 5850,
    });
    expect(completed.status).toBe('COMPLETED');
    expect(completed.actual_output_kg).toBe('5850.00');
    expect(completed.variance_kg).toBe('-150.00');
  });
});
