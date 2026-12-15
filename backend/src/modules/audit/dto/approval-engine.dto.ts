import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateM07AuthorityProfileDto {
  @IsUUID()
  user_id: string;

  @IsOptional()
  @IsUUID()
  employee_id?: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsUUID()
  branch_id?: string;

  @IsOptional()
  @IsString()
  department_name?: string;

  @IsString()
  transaction_category: string;

  @IsString()
  transaction_type: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_amount?: number;

  @IsNumber()
  @Min(0)
  max_amount: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_quantity?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  daily_limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  monthly_limit?: number;

  @IsOptional()
  @IsDateString()
  effective_from?: string;

  @IsOptional()
  @IsDateString()
  effective_until?: string;

  @IsString()
  reason: string;
}

export class CreateM07WorkflowStepDto {
  @IsNumber()
  @Min(1)
  step_order: number;

  @IsString()
  stage_name: string;

  @IsIn(['ROLE', 'EMPLOYEE', 'DEPARTMENT_HEAD', 'AGM'])
  approver_type: string;

  @IsString()
  approver_ref: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  min_approvers?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  required_documents?: string[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  timeout_hours?: number;

  @IsOptional()
  @IsBoolean()
  can_delegate?: boolean;
}

export class CreateM07WorkflowDto {
  @IsString()
  workflow_code: string;

  @IsString()
  name: string;

  @IsString()
  module_code: string;

  @IsString()
  transaction_type: string;

  @IsOptional()
  @IsIn(['SEQUENTIAL', 'PARALLEL', 'CONDITIONAL'])
  routing_mode?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  max_amount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  min_quantity?: number;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsString()
  department_name?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  timeout_hours?: number;

  @IsOptional()
  @IsString()
  escalation_role?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateM07WorkflowStepDto)
  steps: CreateM07WorkflowStepDto[];
}

export class SubmitM07ApprovalRequestDto {
  @IsString()
  module_code: string;

  @IsString()
  transaction_type: string;

  @IsString()
  entity_type: string;

  @IsString()
  entity_id: string;

  @IsOptional()
  @IsString()
  commitment_ref?: string;

  @IsOptional()
  @IsString()
  idempotency_key?: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsString()
  department_name?: string;

  @IsNumber()
  @Min(0)
  amount: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  quantity?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsUUID()
  submitted_by_employee_id?: string;

  @IsString()
  submission_reason: string;

  @IsOptional()
  @IsBoolean()
  is_emergency?: boolean;
}

export class DecideM07ApprovalRequestDto {
  @IsIn([
    'APPROVE',
    'REJECT',
    'RETURN_FOR_CORRECTION',
    'REQUEST_INFO',
    'ESCALATE',
    'WITHDRAW',
  ])
  action: string;

  @IsString()
  comment: string;

  @IsOptional()
  @IsUUID()
  approver_employee_id?: string;
}

export class CreateM07DelegationDto {
  @IsUUID()
  delegate_user_id: string;

  @IsOptional()
  @IsUUID()
  delegate_employee_id?: string;

  @IsUUID()
  authority_profile_id: string;

  @IsOptional()
  @IsUUID()
  mill_id?: string;

  @IsOptional()
  @IsUUID()
  branch_id?: string;

  @IsDateString()
  start_at: string;

  @IsDateString()
  expires_at: string;

  @IsString()
  reason: string;
}

export class RecordM07EmergencyApprovalDto {
  @IsOptional()
  @IsUUID()
  request_id?: string;

  @IsIn([
    'URGENT_PADDY_PROCUREMENT',
    'EQUIPMENT_BREAKDOWN',
    'EMERGENCY_REPAIR',
    'URGENT_TRANSPORT',
    'CRITICAL_INVENTORY',
    'EMERGENCY_PAYMENT',
    'PRODUCTION_SHUTDOWN',
  ])
  emergency_category: string;

  @IsString()
  transaction_ref: string;

  @IsString()
  emergency_reason: string;

  @IsOptional()
  @IsString()
  evidence_note?: string;

  @IsNumber()
  @Min(0)
  amount: number;
}

export class ReviewM07EmergencyApprovalDto {
  @IsIn(['REVIEWED', 'FLAGGED'])
  post_review_status: string;

  @IsString()
  review_notes: string;
}
