import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  MaintenanceWorkOrderEntity,
  MillMachineEntity,
  SupplierEntity,
  SupplierPurchaseOrderEntity,
  UtilityLogEntity,
} from './entities/operations-support.entity.js';
import { OperationsSupportService } from './operations-support.service.js';
import { OperationsSupportController } from './operations-support.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SupplierEntity,
      SupplierPurchaseOrderEntity,
      MillMachineEntity,
      MaintenanceWorkOrderEntity,
      UtilityLogEntity,
    ]),
    AuditModule,
  ],
  controllers: [OperationsSupportController],
  providers: [OperationsSupportService, PermissionGuard],
  exports: [OperationsSupportService],
})
export class OperationsSupportModule {}
