import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class RecordAttendanceDto {
  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsUUID()
  employee_id: string;

  @IsDateString()
  attendance_date: string;

  @IsOptional()
  @IsString()
  shift_name?: string;

  @IsIn(['PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE'])
  status: string;

  @IsOptional()
  @IsString()
  clock_in_time?: string;

  @IsOptional()
  @IsString()
  clock_out_time?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(24)
  regular_hours?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(16)
  overtime_hours?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateLeaveRequestDto {
  @IsUUID()
  employee_id: string;

  @IsIn(['ANNUAL', 'CASUAL', 'MEDICAL', 'NO_PAY'])
  leave_type: string;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.5)
  days_requested: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreatePayrollRunDto {
  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsString()
  pay_period: string;

  @IsUUID()
  employee_id: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  basic_salary_lkr: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  overtime_pay_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  allowances_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  advance_deduction_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  loan_deduction_lkr?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  other_deductions_lkr?: number;
}

export class CreateProductionScheduleDto {
  @IsUUID()
  mill_id: string;

  @IsDateString()
  schedule_date: string;

  @IsOptional()
  @IsString()
  shift_name?: string;

  @IsString()
  paddy_variety: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  planned_input_kg: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(90)
  benchmark_yield_percent?: number;

  @IsOptional()
  @IsUUID()
  machine_id?: string;

  @IsOptional()
  @IsIn(['LOW', 'NORMAL', 'HIGH', 'URGENT'])
  priority?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CompleteProductionScheduleDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  actual_output_kg: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
