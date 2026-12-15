import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AuditLogEntity,
  ApprovalWorkflowEntity,
  ApiAuditTrailEntity,
} from './entities/audit.entity.js';
import {
  M07ApprovalAuditLogEntity,
  M07ApprovalDecisionEntity,
  M07ApprovalRequestEntity,
  M07AuthorityDelegationEntity,
  M07AuthorityProfileEntity,
  M07EmergencyApprovalEntity,
  M07WorkflowDefinitionEntity,
  M07WorkflowStepEntity,
} from './entities/approval-engine.entity.js';
import { AuditService } from './audit.service.js';
import { AuditController } from './audit.controller.js';
import { ApprovalEngineService } from './approval-engine.service.js';
import { ApprovalEngineController } from './approval-engine.controller.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AuditLogEntity,
      ApprovalWorkflowEntity,
      ApiAuditTrailEntity,
      M07AuthorityProfileEntity,
      M07WorkflowDefinitionEntity,
      M07WorkflowStepEntity,
      M07ApprovalRequestEntity,
      M07ApprovalDecisionEntity,
      M07AuthorityDelegationEntity,
      M07EmergencyApprovalEntity,
      M07ApprovalAuditLogEntity,
    ]),
  ],
  controllers: [AuditController, ApprovalEngineController],
  providers: [AuditService, ApprovalEngineService, PermissionGuard],
  exports: [AuditService, ApprovalEngineService],
})
export class AuditModule {}
