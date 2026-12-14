import { Controller, Get, Post, Body, Param, Put, UseGuards } from '@nestjs/common';
import { CompanyService } from './company.service.js';
import { CreateCompanyDto, UpdateCompanyDto, CreateMillDto, UpdateMillDto, CreateBranchDto, CreateWarehouseDto } from './dto/company.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';

@Controller('api/v1/company')
@UseGuards(JwtAuthGuard, PermissionGuard)
@RequirePermission('system_admin', 'view')
export class CompanyController {
  constructor(private companyService: CompanyService) {}

  @Post('companies')
  async createCompany(@Body() createCompanyDto: CreateCompanyDto) {
    return this.companyService.createCompany(createCompanyDto);
  }

  @Get('companies')
  async listCompanies() {
    return this.companyService.listCompanies();
  }

  @Get('companies/:id')
  async getCompany(@Param('id') id: string) {
    return this.companyService.getCompanyById(id);
  }

  @Put('companies/:id')
  async updateCompany(@Param('id') id: string, @Body() updateCompanyDto: UpdateCompanyDto) {
    return this.companyService.updateCompany(id, updateCompanyDto);
  }

  // Mill endpoints
  @Post('mills')
  async createMill(@Body() createMillDto: CreateMillDto) {
    return this.companyService.createMill(createMillDto);
  }

  @Get('mills/:id')
  async getMill(@Param('id') id: string) {
    return this.companyService.getMillById(id);
  }

  @Get('companies/:companyId/mills')
  async getMillsByCompany(@Param('companyId') companyId: string) {
    return this.companyService.getMillsByCompany(companyId);
  }

  // Branch endpoints
  @Post('branches')
  async createBranch(@Body() createBranchDto: CreateBranchDto) {
    return this.companyService.createBranch(createBranchDto);
  }

  @Get('branches/:id')
  async getBranch(@Param('id') id: string) {
    return this.companyService.getBranchById(id);
  }

  // Warehouse endpoints
  @Post('warehouses')
  async createWarehouse(@Body() createWarehouseDto: CreateWarehouseDto) {
    return this.companyService.createWarehouse(createWarehouseDto);
  }

  @Get('warehouses/:id')
  async getWarehouse(@Param('id') id: string) {
    return this.companyService.getWarehouseById(id);
  }

  @Get('branches/:branchId/warehouses')
  async getWarehousesByBranch(@Param('branchId') branchId: string) {
    return this.companyService.getWarehousesByBranch(branchId);
  }
}
