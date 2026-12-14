import { Controller, Delete, Get, Post, Body, Param, Put, Query, UseGuards } from '@nestjs/common';
import { CompanyService } from './company.service.js';
import { CreateCompanyDto, UpdateCompanyDto, CreateMillDto, UpdateMillDto, CreateBranchDto, UpdateBranchDto, CreateWarehouseDto, UpdateWarehouseDto } from './dto/company.dto.js';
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

  @Delete('companies/:id')
  async deleteCompany(@Param('id') id: string) {
    return this.companyService.deleteCompany(id);
  }

  // Mill endpoints
  @Get('mills')
  async listMills() {
    return this.companyService.listMills();
  }

  @Post('mills')
  async createMill(@Body() createMillDto: CreateMillDto) {
    return this.companyService.createMill(createMillDto);
  }

  @Get('mills/:id')
  async getMill(@Param('id') id: string) {
    return this.companyService.getMillById(id);
  }

  @Put('mills/:id')
  async updateMill(@Param('id') id: string, @Body() updateMillDto: UpdateMillDto) {
    return this.companyService.updateMill(id, updateMillDto);
  }

  @Delete('mills/:id')
  async deleteMill(@Param('id') id: string) {
    return this.companyService.deleteMill(id);
  }

  @Get('companies/:companyId/mills')
  async getMillsByCompany(@Param('companyId') companyId: string) {
    return this.companyService.getMillsByCompany(companyId);
  }

  // Branch endpoints
  @Get('branches')
  async listBranches(@Query('mill_id') millId?: string) {
    return this.companyService.listBranches(millId);
  }

  @Post('branches')
  async createBranch(@Body() createBranchDto: CreateBranchDto) {
    return this.companyService.createBranch(createBranchDto);
  }

  @Get('branches/:id')
  async getBranch(@Param('id') id: string) {
    return this.companyService.getBranchById(id);
  }

  @Put('branches/:id')
  async updateBranch(@Param('id') id: string, @Body() updateBranchDto: UpdateBranchDto) {
    return this.companyService.updateBranch(id, updateBranchDto);
  }

  // Warehouse endpoints
  @Get('warehouses')
  async listWarehouses(@Query('branch_id') branchId?: string) {
    return this.companyService.listWarehouses(branchId);
  }

  @Post('warehouses')
  async createWarehouse(@Body() createWarehouseDto: CreateWarehouseDto) {
    return this.companyService.createWarehouse(createWarehouseDto);
  }

  @Get('warehouses/:id')
  async getWarehouse(@Param('id') id: string) {
    return this.companyService.getWarehouseById(id);
  }

  @Put('warehouses/:id')
  async updateWarehouse(@Param('id') id: string, @Body() updateWarehouseDto: UpdateWarehouseDto) {
    return this.companyService.updateWarehouse(id, updateWarehouseDto);
  }

  @Get('branches/:branchId/warehouses')
  async getWarehousesByBranch(@Param('branchId') branchId: string) {
    return this.companyService.getWarehousesByBranch(branchId);
  }
}
