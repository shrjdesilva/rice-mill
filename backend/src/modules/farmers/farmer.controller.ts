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
import { FarmerService } from './farmer.service.js';
import {
  CheckDuplicateFarmerDto,
  CreateFarmDto,
  CreateFarmerDto,
  ListFarmersDto,
  UpdateFarmDto,
  UpdateFarmerDto,
} from './dto/farmer.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Farmers & Farms (M11)')
@ApiBearerAuth()
@Controller('api/v1/farmers')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class FarmerController {
  constructor(private readonly farmerService: FarmerService) {}

  @Get()
  @RequirePermission('procurement', 'view')
  async listFarmers(
    @CurrentUser('companyId') companyId: string,
    @Query() query: ListFarmersDto,
  ) {
    return this.farmerService.listFarmers(companyId, query);
  }

  @Post('check-duplicate')
  @RequirePermission('procurement', 'view')
  async checkDuplicate(
    @CurrentUser('companyId') companyId: string,
    @Body() dto: CheckDuplicateFarmerDto,
  ) {
    return this.farmerService.checkDuplicates(companyId, dto);
  }

  @Get(':id')
  @RequirePermission('procurement', 'view')
  async getFarmer(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.farmerService.getFarmerById(id, companyId);
  }

  @Post()
  @RequirePermission('procurement', 'create')
  async createFarmer(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateFarmerDto,
  ) {
    return this.farmerService.createFarmer(companyId, userId, dto);
  }

  @Put(':id')
  @RequirePermission('procurement', 'edit')
  async updateFarmer(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateFarmerDto,
  ) {
    return this.farmerService.updateFarmer(id, companyId, userId, dto);
  }

  @Get(':id/farms')
  @RequirePermission('procurement', 'view')
  async listFarms(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
  ) {
    return this.farmerService.listFarmsByFarmer(id, companyId);
  }

  @Post(':id/farms')
  @RequirePermission('procurement', 'create')
  async createFarm(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateFarmDto,
  ) {
    return this.farmerService.createFarm(id, companyId, userId, dto);
  }

  @Put(':id/farms/:farmId')
  @RequirePermission('procurement', 'edit')
  async updateFarm(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateFarmDto,
  ) {
    return this.farmerService.updateFarm(id, farmId, companyId, userId, dto);
  }
}
