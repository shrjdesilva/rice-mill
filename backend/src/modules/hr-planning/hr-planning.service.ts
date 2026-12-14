import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  EmployeeAttendanceEntity,
  EmployeeLeaveRequestEntity,
  PayrollRunEntity,
  ProductionScheduleEntity,
} from './entities/hr-planning.entity.js';
import {
  CompleteProductionScheduleDto,
  CreateLeaveRequestDto,
  CreatePayrollRunDto,
  CreateProductionScheduleDto,
  RecordAttendanceDto,
} from './dto/hr-planning.dto.js';

@Injectable()
export class HrPlanningService {
  constructor(
    @InjectRepository(EmployeeAttendanceEntity)
    private readonly attendanceRepo: Repository<EmployeeAttendanceEntity>,
    @InjectRepository(EmployeeLeaveRequestEntity)
    private readonly leaveRepo: Repository<EmployeeLeaveRequestEntity>,
    @InjectRepository(PayrollRunEntity)
    private readonly payrollRepo: Repository<PayrollRunEntity>,
    @InjectRepository(ProductionScheduleEntity)
    private readonly scheduleRepo: Repository<ProductionScheduleEntity>,
  ) {}

  // ==================== M04: Attendance & Overtime ====================

  async listAttendance(companyId: string, millId?: string): Promise<EmployeeAttendanceEntity[]> {
    const where: Record<string, any> = { company_id: companyId };
    if (millId) where.mill_id = millId;
    return this.attendanceRepo.find({
      where,
      order: { attendance_date: 'DESC', created_at: 'DESC' },
      take: 200,
    });
  }

  async recordAttendance(
    companyId: string,
    userId: string,
    dto: RecordAttendanceDto,
  ): Promise<EmployeeAttendanceEntity> {
    const record = this.attendanceRepo.create({
      company_id: companyId,
      mill_id: dto.mill_id || null,
      employee_id: dto.employee_id,
      attendance_date: dto.attendance_date,
      shift_name: dto.shift_name || 'DAY_SHIFT',
      status: dto.status,
      clock_in_time: dto.clock_in_time || null,
      clock_out_time: dto.clock_out_time || null,
      regular_hours: Number(dto.regular_hours ?? (dto.status === 'ABSENT' ? 0 : 8)).toFixed(2),
      overtime_hours: Number(dto.overtime_hours ?? 0).toFixed(2),
      notes: dto.notes || null,
      recorded_by: userId,
    });
    return this.attendanceRepo.save(record);
  }

  // ==================== M04: Leave Requests (SoD) ====================

  async listLeaves(companyId: string): Promise<EmployeeLeaveRequestEntity[]> {
    return this.leaveRepo.find({
      where: { company_id: companyId },
      order: { created_at: 'DESC' },
      take: 200,
    });
  }

  async createLeaveRequest(
    companyId: string,
    userId: string,
    dto: CreateLeaveRequestDto,
  ): Promise<EmployeeLeaveRequestEntity> {
    if (dto.end_date < dto.start_date) {
      throw new BadRequestException('Leave end_date cannot be earlier than start_date');
    }
    const leave = this.leaveRepo.create({
      company_id: companyId,
      employee_id: dto.employee_id,
      leave_type: dto.leave_type,
      start_date: dto.start_date,
      end_date: dto.end_date,
      days_requested: Number(dto.days_requested).toFixed(2),
      reason: dto.reason || null,
      status: 'PENDING_APPROVAL',
      submitted_by: userId,
    });
    return this.leaveRepo.save(leave);
  }

  async approveLeaveRequest(
    companyId: string,
    id: string,
    approverUserId: string,
  ): Promise<EmployeeLeaveRequestEntity> {
    const leave = await this.leaveRepo.findOneBy({ id, company_id: companyId });
    if (!leave) throw new NotFoundException('Leave request not found');
    if (leave.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Leave request is already ${leave.status}`);
    }
    if (leave.submitted_by === approverUserId) {
      throw new ForbiddenException(
        'Segregation of duties violation: submitter cannot self-approve a leave request',
      );
    }
    leave.status = 'APPROVED';
    leave.approved_by = approverUserId;
    leave.approved_at = new Date();
    return this.leaveRepo.save(leave);
  }

  async rejectLeaveRequest(
    companyId: string,
    id: string,
    approverUserId: string,
  ): Promise<EmployeeLeaveRequestEntity> {
    const leave = await this.leaveRepo.findOneBy({ id, company_id: companyId });
    if (!leave) throw new NotFoundException('Leave request not found');
    if (leave.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Leave request is already ${leave.status}`);
    }
    leave.status = 'REJECTED';
    leave.approved_by = approverUserId;
    leave.approved_at = new Date();
    return this.leaveRepo.save(leave);
  }

  // ==================== M04: Payroll Runs (SoD) ====================

  async listPayrollRuns(companyId: string, payPeriod?: string): Promise<PayrollRunEntity[]> {
    const where: Record<string, any> = { company_id: companyId };
    if (payPeriod) where.pay_period = payPeriod;
    return this.payrollRepo.find({
      where,
      order: { created_at: 'DESC' },
      take: 200,
    });
  }

  async createPayrollRun(
    companyId: string,
    userId: string,
    dto: CreatePayrollRunDto,
  ): Promise<PayrollRunEntity> {
    const basic = Number(dto.basic_salary_lkr || 0);
    const overtime = Number(dto.overtime_pay_lkr || 0);
    const allowances = Number(dto.allowances_lkr || 0);
    const advance = Number(dto.advance_deduction_lkr || 0);
    const loan = Number(dto.loan_deduction_lkr || 0);
    const otherDed = Number(dto.other_deductions_lkr || 0);

    const netPay = basic + overtime + allowances - advance - loan - otherDed;
    if (netPay < 0) {
      throw new BadRequestException(
        `Net pay cannot be negative (computed LKR ${netPay.toFixed(2)})`,
      );
    }

    const count = await this.payrollRepo.count({ where: { company_id: companyId } });
    const payrollCode = `PAY-${String(count + 1).padStart(5, '0')}`;

    const run = this.payrollRepo.create({
      company_id: companyId,
      mill_id: dto.mill_id || null,
      payroll_code: payrollCode,
      pay_period: dto.pay_period,
      employee_id: dto.employee_id,
      basic_salary_lkr: basic.toFixed(2),
      overtime_pay_lkr: overtime.toFixed(2),
      allowances_lkr: allowances.toFixed(2),
      advance_deduction_lkr: advance.toFixed(2),
      loan_deduction_lkr: loan.toFixed(2),
      other_deductions_lkr: otherDed.toFixed(2),
      net_pay_lkr: netPay.toFixed(2),
      status: 'PENDING_APPROVAL',
      submitted_by: userId,
    });
    return this.payrollRepo.save(run);
  }

  async approvePayrollRun(
    companyId: string,
    id: string,
    approverUserId: string,
  ): Promise<PayrollRunEntity> {
    const run = await this.payrollRepo.findOneBy({ id, company_id: companyId });
    if (!run) throw new NotFoundException('Payroll run not found');
    if (run.status !== 'PENDING_APPROVAL') {
      throw new BadRequestException(`Payroll run is already ${run.status}`);
    }
    if (run.submitted_by === approverUserId) {
      throw new ForbiddenException(
        'Segregation of duties violation: submitter cannot self-approve payroll',
      );
    }
    run.status = 'APPROVED';
    run.approved_by = approverUserId;
    run.approved_at = new Date();
    return this.payrollRepo.save(run);
  }

  async markPayrollPaid(companyId: string, id: string): Promise<PayrollRunEntity> {
    const run = await this.payrollRepo.findOneBy({ id, company_id: companyId });
    if (!run) throw new NotFoundException('Payroll run not found');
    if (run.status !== 'APPROVED') {
      throw new BadRequestException('Only APPROVED payroll runs can be marked PAID');
    }
    run.status = 'PAID';
    run.paid_at = new Date();
    return this.payrollRepo.save(run);
  }

  // ==================== M21: Production Planning & Scheduling ====================

  async listSchedules(companyId: string, millId?: string): Promise<ProductionScheduleEntity[]> {
    const where: Record<string, any> = { company_id: companyId };
    if (millId) where.mill_id = millId;
    return this.scheduleRepo.find({
      where,
      order: { schedule_date: 'DESC', created_at: 'DESC' },
      take: 200,
    });
  }

  async createSchedule(
    companyId: string,
    userId: string,
    dto: CreateProductionScheduleDto,
  ): Promise<ProductionScheduleEntity> {
    const benchmark = Number(dto.benchmark_yield_percent ?? 60.0);
    const plannedInput = Number(dto.planned_input_kg);
    const plannedOutput = (plannedInput * benchmark) / 100;

    const count = await this.scheduleRepo.count({ where: { company_id: companyId } });
    const scheduleCode = `SCH-${String(count + 1).padStart(5, '0')}`;

    const schedule = this.scheduleRepo.create({
      company_id: companyId,
      mill_id: dto.mill_id,
      schedule_code: scheduleCode,
      schedule_date: dto.schedule_date,
      shift_name: dto.shift_name || 'DAY_SHIFT',
      paddy_variety: dto.paddy_variety,
      planned_input_kg: plannedInput.toFixed(2),
      benchmark_yield_percent: benchmark.toFixed(2),
      planned_output_kg: plannedOutput.toFixed(2),
      machine_id: dto.machine_id || null,
      priority: dto.priority || 'NORMAL',
      status: 'PLANNED',
      notes: dto.notes || null,
      created_by: userId,
    });
    return this.scheduleRepo.save(schedule);
  }

  async completeSchedule(
    companyId: string,
    id: string,
    dto: CompleteProductionScheduleDto,
  ): Promise<ProductionScheduleEntity> {
    const schedule = await this.scheduleRepo.findOneBy({ id, company_id: companyId });
    if (!schedule) throw new NotFoundException('Production schedule not found');
    if (schedule.status === 'COMPLETED' || schedule.status === 'CANCELLED') {
      throw new BadRequestException(`Schedule is already ${schedule.status}`);
    }

    const actual = Number(dto.actual_output_kg);
    const planned = Number(schedule.planned_output_kg);
    const variance = actual - planned;

    schedule.actual_output_kg = actual.toFixed(2);
    schedule.variance_kg = variance.toFixed(2);
    schedule.status = 'COMPLETED';
    if (dto.notes) schedule.notes = dto.notes;
    return this.scheduleRepo.save(schedule);
  }
}
