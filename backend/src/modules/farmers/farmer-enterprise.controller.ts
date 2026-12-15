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
import { FarmerEnterpriseService } from './farmer-enterprise.service.js';
import {
  AddM11FarmerDocumentDto,
  CreateM11AgreementDto,
  CreateM11CultivationDto,
  CreateM11SeasonDto,
  DecideM11VerificationDto,
  RecordM11ActualHarvestDto,
} from './dto/farmer-enterprise.dto.js';

@ApiTags('M11 – Farmer & Farm Enterprise Management')
@ApiBearerAuth()
@Controller('api/v1/m11')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class FarmerEnterpriseController {
  constructor(private readonly svc: FarmerEnterpriseService) {}

  @Get('dashboard')
  @RequirePermission('procurement', 'view')
  async getDashboard(@CurrentUser('companyId') companyId: string) {
    return this.svc.getDashboard(companyId);
  }

  @Post('seasons/seed-defaults')
  @RequirePermission('procurement', 'create')
  async seedSeasons(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.svc.seedDefaultSeasons(companyId, userId);
  }

  @Post('seasons')
  @RequirePermission('procurement', 'create')
  async createSeason(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM11SeasonDto,
  ) {
    return this.svc.createSeason(companyId, userId, dto);
  }

  @Post('cultivations')
  @RequirePermission('procurement', 'create')
  async createCultivation(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM11CultivationDto,
  ) {
    return this.svc.createCultivationRecord(companyId, userId, dto);
  }

  @Post('cultivations/:id/actual-harvest')
  @RequirePermission('procurement', 'edit')
  async recordActualHarvest(
    @CurrentUser('companyId') companyId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordM11ActualHarvestDto,
  ) {
    return this.svc.recordActualHarvest(companyId, id, dto);
  }

  @Post('documents')
  @RequirePermission('procurement', 'create')
  async addDocument(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: AddM11FarmerDocumentDto,
  ) {
    return this.svc.addDocument(companyId, userId, dto);
  }

  @Post('documents/:id/verify')
  @RequirePermission('procurement', 'edit')
  async verifyDocument(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.verifyDocument(companyId, id, userId);
  }

  @Post('agreements')
  @RequirePermission('procurement', 'create')
  async createAgreement(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateM11AgreementDto,
  ) {
    return this.svc.createAgreement(companyId, userId, dto);
  }

  @Post('farmers/:id/verify')
  @RequirePermission('procurement', 'edit')
  async decideVerification(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecideM11VerificationDto,
  ) {
    return this.svc.decideVerification(companyId, id, userId, dto);
  }

  @Get('farmers/:id/readonly-ledger')
  @RequirePermission('procurement', 'view')
  async getReadOnlyLedger(
    @CurrentUser('companyId') companyId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.svc.getFarmerReadOnlySummary(companyId, id);
  }
}
