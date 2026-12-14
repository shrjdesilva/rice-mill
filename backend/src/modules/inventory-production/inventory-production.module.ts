import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PaddyLotEntity,
  StockMovementEntity,
  ProductionBatchEntity,
  ProductionOutputEntity,
  ProductionVarianceEntity,
} from './entities/inventory-production.entity.js';
import { InventoryProductionService } from './inventory-production.service.js';
import { InventoryProductionController } from './inventory-production.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { UserMillScopeGuard } from '../auth/guards/user-mill-scope.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PaddyLotEntity,
      StockMovementEntity,
      ProductionBatchEntity,
      ProductionOutputEntity,
      ProductionVarianceEntity,
    ]),
    AuditModule,
  ],
  controllers: [InventoryProductionController],
  providers: [InventoryProductionService, PermissionGuard, UserMillScopeGuard],
  exports: [InventoryProductionService],
})
export class InventoryProductionModule {}
