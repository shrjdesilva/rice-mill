import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  FarmerPaymentAllocationEntity,
  FarmerPaymentEntity,
} from './entities/farmer-settlement.entity.js';
import { FarmerEntity } from '../farmers/entities/farmer.entity.js';
import { PaddyPurchaseEntity } from '../procurement/entities/procurement.entity.js';
import { FarmerSettlementService } from './farmer-settlement.service.js';
import { FarmerSettlementController } from './farmer-settlement.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FarmerPaymentEntity,
      FarmerPaymentAllocationEntity,
      FarmerEntity,
      PaddyPurchaseEntity,
    ]),
    AuditModule,
  ],
  controllers: [FarmerSettlementController],
  providers: [FarmerSettlementService, PermissionGuard],
  exports: [FarmerSettlementService],
})
export class FarmerSettlementModule {}
