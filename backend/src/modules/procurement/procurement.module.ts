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
import {
  M13AdvanceAllocationEntity,
  M13CustomerMillingReceivingEntity,
  M13FarmerAdvanceEntity,
  M13PaymentScheduleEntity,
  M13WeightDiscrepancyEntity,
} from './entities/procurement-enterprise.entity.js';
import {
  M14CalibrationRecordEntity,
  M14OfflineSyncEventEntity,
  M14RawDiagnosticEntity,
  M14TicketPrintLogEntity,
  M14WeighingSessionEntity,
  M14WindowsConnectorEntity,
} from './entities/weighbridge-hardware.entity.js';
import { FarmerEntity } from '../farmers/entities/farmer.entity.js';
import { PaddyVarietyEntity } from '../paddy-pricing/entities/paddy-pricing.entity.js';
import {
  PaddyLotEntity,
  StockMovementEntity,
} from '../inventory-production/entities/inventory-production.entity.js';
import { ProcurementService } from './procurement.service.js';
import { ProcurementController } from './procurement.controller.js';
import { ProcurementEnterpriseService } from './procurement-enterprise.service.js';
import { ProcurementEnterpriseController } from './procurement-enterprise.controller.js';
import { WeighbridgeHardwareService } from './weighbridge-hardware.service.js';
import { WeighbridgeHardwareController } from './weighbridge-hardware.controller.js';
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
      M13WeightDiscrepancyEntity,
      M13PaymentScheduleEntity,
      M13FarmerAdvanceEntity,
      M13AdvanceAllocationEntity,
      M13CustomerMillingReceivingEntity,
      M14WindowsConnectorEntity,
      M14RawDiagnosticEntity,
      M14WeighingSessionEntity,
      M14CalibrationRecordEntity,
      M14OfflineSyncEventEntity,
      M14TicketPrintLogEntity,
      FarmerEntity,
      PaddyVarietyEntity,
      PaddyLotEntity,
      StockMovementEntity,
    ]),
    PaddyPricingModule,
    AuditModule,
  ],
  controllers: [
    ProcurementController,
    ProcurementEnterpriseController,
    WeighbridgeHardwareController,
  ],
  providers: [
    ProcurementService,
    ProcurementEnterpriseService,
    WeighbridgeHardwareService,
    PermissionGuard,
  ],
  exports: [ProcurementService, ProcurementEnterpriseService, WeighbridgeHardwareService],
})
export class ProcurementModule {}
