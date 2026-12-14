import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  ByProductLotEntity,
  DryingBatchEntity,
  ProductionBatchCostEntity,
} from './entities/drying-costing-byproducts.entity.js';
import {
  PaddyLotEntity,
  ProductionBatchEntity,
  ProductionOutputEntity,
  StockMovementEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import { DryingCostingByProductsService } from './drying-costing-byproducts.service.js';
import { DryingCostingByProductsController } from './drying-costing-byproducts.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DryingBatchEntity,
      ProductionBatchCostEntity,
      ByProductLotEntity,
      PaddyLotEntity,
      ProductionBatchEntity,
      ProductionOutputEntity,
      StockMovementEntity,
    ]),
    AuditModule,
  ],
  controllers: [DryingCostingByProductsController],
  providers: [DryingCostingByProductsService, PermissionGuard],
  exports: [DryingCostingByProductsService],
})
export class DryingCostingByProductsModule {}
