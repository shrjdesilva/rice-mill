import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  DriverEntity,
  PaddyPurchaseEntity,
  TransportTripEntity,
  VehicleEntity,
  WeighbridgeDeviceEntity,
  WeighbridgeTicketEntity,
} from './entities/procurement.entity.js';
import { FarmerEntity } from '../farmers/entities/farmer.entity.js';
import { PaddyVarietyEntity } from '../paddy-pricing/entities/paddy-pricing.entity.js';
import {
  PaddyLotEntity,
  StockMovementEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import { ProcurementService } from './procurement.service.js';
import { ProcurementController } from './procurement.controller.js';
import { PaddyPricingModule } from '../paddy-pricing/paddy-pricing.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      VehicleEntity,
      DriverEntity,
      TransportTripEntity,
      WeighbridgeDeviceEntity,
      WeighbridgeTicketEntity,
      PaddyPurchaseEntity,
      FarmerEntity,
      PaddyVarietyEntity,
      PaddyLotEntity,
      StockMovementEntity,
    ]),
    PaddyPricingModule,
    AuditModule,
  ],
  controllers: [ProcurementController],
  providers: [ProcurementService, PermissionGuard],
  exports: [ProcurementService],
})
export class ProcurementModule {}
