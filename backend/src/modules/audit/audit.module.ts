import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLogEntity, ApprovalWorkflowEntity, ApiAuditTrailEntity } from './entities/audit.entity.js';
import { AuditService } from './audit.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLogEntity, ApprovalWorkflowEntity, ApiAuditTrailEntity])],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
