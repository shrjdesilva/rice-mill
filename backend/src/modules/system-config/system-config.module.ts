import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SystemConfigEntity } from './entities/system-config.entity.js';
import {
  M09ConfigBackupEntity,
  M09ConfigDefinitionEntity,
  M09ConfigVersionEntity,
  M09DocumentNumberingRuleEntity,
  M09IntegrationConfigEntity,
  M09NotificationRuleEntity,
  M09UomDefinitionEntity,
} from './entities/enterprise-config.entity.js';
import { SystemConfigService } from './system-config.service.js';
import { SystemConfigController } from './system-config.controller.js';
import { EnterpriseConfigService } from './enterprise-config.service.js';
import { EnterpriseConfigController } from './enterprise-config.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SystemConfigEntity,
      M09ConfigDefinitionEntity,
      M09ConfigVersionEntity,
      M09DocumentNumberingRuleEntity,
      M09UomDefinitionEntity,
      M09IntegrationConfigEntity,
      M09NotificationRuleEntity,
      M09ConfigBackupEntity,
    ]),
    AuditModule,
  ],
  controllers: [SystemConfigController, EnterpriseConfigController],
  providers: [SystemConfigService, EnterpriseConfigService, PermissionGuard],
  exports: [SystemConfigService, EnterpriseConfigService],
})
export class SystemConfigModule {}
