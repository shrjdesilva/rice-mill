import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AuditLogEntity,
  ApprovalWorkflowEntity,
  ApiAuditTrailEntity,
} from './entities/audit.entity.js';
import { AuditService } from './audit.service.js';
import { AuditController } from './audit.controller.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AuditLogEntity,
      ApprovalWorkflowEntity,
      ApiAuditTrailEntity,
    ]),
  ],
  controllers: [AuditController],
  providers: [AuditService, PermissionGuard],
  exports: [AuditService],
})
export class AuditModule {}
