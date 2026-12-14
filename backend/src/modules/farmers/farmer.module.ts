import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FarmEntity, FarmerEntity } from './entities/farmer.entity.js';
import { FarmerService } from './farmer.service.js';
import { FarmerController } from './farmer.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([FarmerEntity, FarmEntity]), AuditModule],
  controllers: [FarmerController],
  providers: [FarmerService, PermissionGuard],
  exports: [FarmerService],
})
export class FarmerModule {}
