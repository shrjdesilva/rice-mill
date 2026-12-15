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
import {
  M08DataExportLogEntity,
  M08DeviceSecurityLogEntity,
  M08RetentionPolicyEntity,
  M08SecurityAlertRuleEntity,
  M08SecurityEventEntity,
  M08SecurityIncidentEntity,
} from './entities/audit-security.entity.js';
import { AuditService } from './audit.service.js';
import { AuditController } from './audit.controller.js';
import { ApprovalEngineService } from './approval-engine.service.js';
import { ApprovalEngineController } from './approval-engine.controller.js';
import { AuditSecurityService } from './audit-security.service.js';
import { AuditSecurityController } from './audit-security.controller.js';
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
      M08SecurityEventEntity,
      M08SecurityAlertRuleEntity,
      M08SecurityIncidentEntity,
      M08DeviceSecurityLogEntity,
      M08DataExportLogEntity,
      M08RetentionPolicyEntity,
    ]),
  ],
  controllers: [AuditController, ApprovalEngineController, AuditSecurityController],
  providers: [AuditService, ApprovalEngineService, AuditSecurityService, PermissionGuard],
  exports: [AuditService, ApprovalEngineService, AuditSecurityService],
})
export class AuditModule {}
