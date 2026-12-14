import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  RiceProductEntity,
  ShopEntity,
  ShopVisitEntity,
} from './entities/commercial-master.entity.js';
import { CommercialMasterService } from './commercial-master.service.js';
import { CommercialMasterController } from './commercial-master.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([RiceProductEntity, ShopEntity, ShopVisitEntity]),
    AuditModule,
  ],
  controllers: [CommercialMasterController],
  providers: [CommercialMasterService, PermissionGuard],
  exports: [CommercialMasterService],
})
export class CommercialMasterModule {}
