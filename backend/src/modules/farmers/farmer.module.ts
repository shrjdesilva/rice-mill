import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FarmEntity, FarmerEntity } from './entities/farmer.entity.js';
import {
  M11CultivationRecordEntity,
  M11CultivationSeasonEntity,
  M11FarmerAgreementEntity,
  M11FarmerDocumentEntity,
  M11FarmerVerificationLogEntity,
} from './entities/farmer-enterprise.entity.js';
import { FarmerService } from './farmer.service.js';
import { FarmerController } from './farmer.controller.js';
import { FarmerEnterpriseService } from './farmer-enterprise.service.js';
import { FarmerEnterpriseController } from './farmer-enterprise.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FarmerEntity,
      FarmEntity,
      M11CultivationSeasonEntity,
      M11CultivationRecordEntity,
      M11FarmerDocumentEntity,
      M11FarmerAgreementEntity,
      M11FarmerVerificationLogEntity,
    ]),
    AuditModule,
  ],
  controllers: [FarmerController, FarmerEnterpriseController],
  providers: [FarmerService, FarmerEnterpriseService, PermissionGuard],
  exports: [FarmerService, FarmerEnterpriseService],
})
export class FarmerModule {}
