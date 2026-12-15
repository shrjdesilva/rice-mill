import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PaddyPriceRuleEntity,
  PaddyVarietyEntity,
} from './entities/paddy-pricing.entity.js';
import {
  M12FarmerPriceAgreementEntity,
  M12LocationPriceRuleEntity,
  M12MoistureStandardEntity,
  M12PriceHistoryLogEntity,
  M12QualityGradeEntity,
} from './entities/variety-pricing-enterprise.entity.js';
import { PaddyPricingService } from './paddy-pricing.service.js';
import { PaddyPricingController } from './paddy-pricing.controller.js';
import { VarietyPricingEnterpriseService } from './variety-pricing-enterprise.service.js';
import { VarietyPricingEnterpriseController } from './variety-pricing-enterprise.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PaddyVarietyEntity,
      PaddyPriceRuleEntity,
      M12QualityGradeEntity,
      M12MoistureStandardEntity,
      M12LocationPriceRuleEntity,
      M12FarmerPriceAgreementEntity,
      M12PriceHistoryLogEntity,
    ]),
    AuditModule,
  ],
  controllers: [PaddyPricingController, VarietyPricingEnterpriseController],
  providers: [PaddyPricingService, VarietyPricingEnterpriseService, PermissionGuard],
  exports: [PaddyPricingService, VarietyPricingEnterpriseService],
})
export class PaddyPricingModule {}
