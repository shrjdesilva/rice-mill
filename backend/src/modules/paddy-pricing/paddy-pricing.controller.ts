import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PaddyPricingService } from './paddy-pricing.service.js';
import {
  CalculatePaddyPriceDto,
  CreatePaddyPriceRuleDto,
  CreatePaddyVarietyDto,
  ListPaddyPriceRulesDto,
  ReviewPaddyPriceRuleDto,
  UpdatePaddyVarietyDto,
} from './dto/paddy-pricing.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Paddy Varieties & Pricing (M12)')
@ApiBearerAuth()
@Controller('api/v1/paddy-pricing')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class PaddyPricingController {
  constructor(private readonly pricingService: PaddyPricingService) {}

  @Get('varieties')
  @RequirePermission('procurement', 'view')
  async listVarieties(@CurrentUser('companyId') companyId: string) {
    return this.pricingService.listVarieties(companyId);
  }

  @Post('varieties')
  @RequirePermission('procurement', 'create')
  async createVariety(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreatePaddyVarietyDto,
  ) {
    return this.pricingService.createVariety(companyId, userId, dto);
  }

  @Post('varieties/seed-defaults')
  @RequirePermission('procurement', 'create')
  async seedDefaultVarieties(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.pricingService.seedDefaultVarieties(companyId, userId);
  }

  @Put('varieties/:id')
  @RequirePermission('procurement', 'edit')
  async updateVariety(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdatePaddyVarietyDto,
  ) {
    return this.pricingService.updateVariety(id, companyId, userId, dto);
  }

  @Get('rules')
  @RequirePermission('procurement', 'view')
  async listPriceRules(
    @CurrentUser('companyId') companyId: string,
    @Query() query: ListPaddyPriceRulesDto,
  ) {
    return this.pricingService.listPriceRules(companyId, query);
  }

  @Post('rules')
  @RequirePermission('procurement', 'create')
  async createPriceRule(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreatePaddyPriceRuleDto,
  ) {
    return this.pricingService.createPriceRule(companyId, userId, dto);
  }

  @Post('rules/:id/approve')
  @RequirePermission('procurement', 'approve')
  async approvePriceRule(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewPaddyPriceRuleDto,
  ) {
    return this.pricingService.approvePriceRule(id, companyId, userId, dto.approval_notes);
  }

  @Post('rules/:id/reject')
  @RequirePermission('procurement', 'approve')
  async rejectPriceRule(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReviewPaddyPriceRuleDto,
  ) {
    return this.pricingService.rejectPriceRule(id, companyId, userId, dto.approval_notes);
  }

  @Post('calculate')
  @RequirePermission('procurement', 'view')
  async calculatePrice(
    @CurrentUser('companyId') companyId: string,
    @Body() dto: CalculatePaddyPriceDto,
  ) {
    return this.pricingService.calculatePrice(companyId, dto);
  }
}
