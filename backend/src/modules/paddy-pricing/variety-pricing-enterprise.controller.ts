import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { VarietyPricingEnterpriseService } from './variety-pricing-enterprise.service.js';
import {
  CreateM12FarmerAgreementDto,
  CreateM12LocationRuleDto,
  CreateM12MoistureStandardDto,
  CreateM12QualityGradeDto,
  SimulateM12PricingDto,
} from './dto/variety-pricing-enterprise.dto.js';

@ApiTags('M12 – Paddy Variety & Pricing Enterprise Engine')
@ApiBearerAuth()
@Controller('api/v1/m12')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class VarietyPricingEnterpriseController {
  constructor(private readonly svc: VarietyPricingEnterpriseService) {}

  @Get('dashboard')
  @RequirePermission('procurement', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.svc.getDashboard(companyId);
  }

  @Post('varieties/:id/toggle-status')
  @RequirePermission('procurement', 'edit')
  async toggleVarietyStatus(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.toggleVarietyStatus(companyId, id, userId);
  }

  @Post('grades')
  @RequirePermission('procurement', 'create')
  async createGrade(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM12QualityGradeDto,
  ) {
    return this.svc.createQualityGrade(companyId, userId, dto);
  }

  @Post('moisture-standards')
  @RequirePermission('procurement', 'create')
  async createMoistureStandard(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM12MoistureStandardDto,
  ) {
    return this.svc.createMoistureStandard(companyId, userId, dto);
  }

  @Post('location-rules')
  @RequirePermission('procurement', 'create')
  async createLocationRule(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM12LocationRuleDto,
  ) {
    return this.svc.createLocationRule(companyId, userId, dto);
  }

  @Post('location-rules/:id/approve')
  @RequirePermission('procurement', 'approve')
  async approveLocationRule(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.approveLocationRule(companyId, id, userId);
  }

  @Post('farmer-agreements')
  @RequirePermission('procurement', 'create')
  async createFarmerAgreement(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM12FarmerAgreementDto,
  ) {
    return this.svc.createFarmerAgreement(companyId, userId, dto);
  }

  @Post('farmer-agreements/:id/approve')
  @RequirePermission('procurement', 'approve')
  async approveFarmerAgreement(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.approveFarmerAgreement(companyId, id, userId);
  }

  @Post('simulate')
  @RequirePermission('procurement', 'view')
  async simulate(
    @CurrentUser('companyId') companyId: string,
    @Body() dto: SimulateM12PricingDto,
  ) {
    return this.svc.simulatePricing(companyId, dto);
  }
}
