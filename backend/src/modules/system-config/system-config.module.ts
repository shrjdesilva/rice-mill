import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SystemConfigEntity } from './entities/system-config.entity.js';
import { SystemConfigService } from './system-config.service.js';
import { SystemConfigController } from './system-config.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([SystemConfigEntity]), AuditModule],
  controllers: [SystemConfigController],
  providers: [SystemConfigService, PermissionGuard],
  exports: [SystemConfigService],
})
export class SystemConfigModule {}
