import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module.js';
import {
  FinishedGoodsLotEntity,
  FinishedGoodsStockMovementEntity,
  PackagingRunEntity,
  QualityInspectionEntity,
} from './entities/quality-finished-goods.entity.js';
import {
  PackagingBagDesignEntity,
  PackagingBagSizeEntity,
  PackagingMaterialEntity,
  PackagingMaterialMovementEntity,
  PackingOrderEntity,
  PackingWeightCheckEntity,
  RepackingOrderEntity,
} from './entities/advanced-packaging.entity.js';
import { QualityFinishedGoodsController } from './quality-finished-goods.controller.js';
import { QualityFinishedGoodsService } from './quality-finished-goods.service.js';
import { AdvancedPackagingService } from './advanced-packaging.service.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { UserMillScopeGuard } from '../auth/guards/user-mill-scope.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      FinishedGoodsLotEntity,
      QualityInspectionEntity,
      PackagingRunEntity,
      FinishedGoodsStockMovementEntity,
      PackagingBagSizeEntity,
      PackagingBagDesignEntity,
      PackagingMaterialEntity,
      PackagingMaterialMovementEntity,
      PackingOrderEntity,
      PackingWeightCheckEntity,
      RepackingOrderEntity,
    ]),
    AuditModule,
  ],
  controllers: [QualityFinishedGoodsController],
  providers: [
    QualityFinishedGoodsService,
    AdvancedPackagingService,
    PermissionGuard,
    UserMillScopeGuard,
  ],
  exports: [QualityFinishedGoodsService, AdvancedPackagingService],
})
export class QualityFinishedGoodsModule {}
