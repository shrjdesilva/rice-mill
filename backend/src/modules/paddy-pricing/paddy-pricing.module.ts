import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PaddyPriceRuleEntity,
  PaddyVarietyEntity,
} from './entities/paddy-pricing.entity.js';
import { PaddyPricingService } from './paddy-pricing.service.js';
import { PaddyPricingController } from './paddy-pricing.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaddyVarietyEntity, PaddyPriceRuleEntity]),
    AuditModule,
  ],
  controllers: [PaddyPricingController],
  providers: [PaddyPricingService, PermissionGuard],
  exports: [PaddyPricingService],
})
export class PaddyPricingModule {}
