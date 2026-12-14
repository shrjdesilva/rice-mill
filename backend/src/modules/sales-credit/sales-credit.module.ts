import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CustomerReceiptAllocationEntity,
  CustomerReceiptEntity,
  DeliveryEntity,
  SalesInvoiceEntity,
  SalesOrderEntity,
  ShopReturnEntity,
} from './entities/sales-credit.entity.js';
import {
  RiceProductEntity,
  ShopEntity,
} from '../commercial-master/entities/commercial-master.entity.js';
import { SalesCreditService } from './sales-credit.service.js';
import { SalesCreditController } from './sales-credit.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SalesOrderEntity,
      SalesInvoiceEntity,
      DeliveryEntity,
      ShopReturnEntity,
      CustomerReceiptEntity,
      CustomerReceiptAllocationEntity,
      ShopEntity,
      RiceProductEntity,
    ]),
    AuditModule,
  ],
  controllers: [SalesCreditController],
  providers: [SalesCreditService, PermissionGuard],
  exports: [SalesCreditService],
})
export class SalesCreditModule {}
