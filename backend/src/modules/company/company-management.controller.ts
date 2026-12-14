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
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { CompanyManagementService } from './company-management.service.js';
import {
  AddDocumentVersionDto,
  CompanyLifecycleReasonDto,
  CreateBusinessActivityDto,
  CreateCompanyAddressDto,
  CreateCompanyContactDto,
  CreateDirectorDto,
  CreateShareholderDto,
  RegisterM01CompanyDto,
  UploadCompanyDocumentDto,
  UpsertBrandingDto,
  UpsertFinancialIdentityDto,
  UpsertLegalDetailsDto,
} from './dto/company-profile.dto.js';

@ApiTags('M01 – Company Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/m01/companies')
export class CompanyManagementController {
  constructor(private readonly service: CompanyManagementService) {}

  @Get('dashboard')
  @RequirePermission('company', 'view')
  getDashboard() {
    return this.service.getDashboardOverview();
  }

  @Get('directory')
  @RequirePermission('company', 'view')
  listDirectory(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.listDirectory({
      search,
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Post('register')
  @RequirePermission('company', 'create')
  registerCompany(
    @Body() dto: RegisterM01CompanyDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.registerCompany(dto, userId);
  }

  @Get(':id/profile')
  @RequirePermission('company', 'view')
  getProfile(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.getCompanyProfile(id);
  }

  @Put(':id/legal')
  @RequirePermission('company', 'edit')
  upsertLegal(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpsertLegalDetailsDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.upsertLegalDetails(id, dto, userId);
  }

  @Post(':id/addresses')
  @RequirePermission('company', 'edit')
  addAddress(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateCompanyAddressDto,
  ) {
    return this.service.addAddress(id, dto);
  }

  @Post(':id/contacts')
  @RequirePermission('company', 'edit')
  addContact(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateCompanyContactDto,
  ) {
    return this.service.addContact(id, dto);
  }

  @Post(':id/activities')
  @RequirePermission('company', 'edit')
  addActivity(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateBusinessActivityDto,
  ) {
    return this.service.addBusinessActivity(id, dto);
  }

  @Post(':id/directors')
  @RequirePermission('company', 'directors.manage')
  addDirector(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateDirectorDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.addDirector(id, dto, userId);
  }

  @Post(':id/shareholders')
  @RequirePermission('company', 'ownership.manage')
  addShareholder(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateShareholderDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.addShareholder(id, dto, userId);
  }

  @Post(':id/documents')
  @RequirePermission('company', 'documents.upload')
  uploadDocument(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UploadCompanyDocumentDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.uploadDocument(id, dto, userId);
  }

  @Post(':id/documents/:docId/versions')
  @RequirePermission('company', 'documents.upload')
  addDocumentVersion(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('docId', new ParseUUIDPipe()) docId: string,
    @Body() dto: AddDocumentVersionDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.addDocumentVersion(id, docId, dto, userId);
  }

  @Post(':id/documents/:docId/verify')
  @RequirePermission('company', 'documents.verify')
  verifyDocument(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('docId', new ParseUUIDPipe()) docId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.verifyDocument(id, docId, userId);
  }

  @Put(':id/branding')
  @RequirePermission('company', 'branding.manage')
  upsertBranding(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpsertBrandingDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.upsertBranding(id, dto, userId);
  }

  @Put(':id/financial-identity')
  @RequirePermission('company', 'financial_identity.manage')
  upsertFinancialIdentity(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpsertFinancialIdentityDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.upsertFinancialIdentity(id, dto, userId);
  }

  @Post(':id/submit')
  @RequirePermission('company', 'submit')
  submitForApproval(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CompanyLifecycleReasonDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.submitForApproval(id, dto.reason, userId);
  }

  @Post(':id/approve')
  @RequirePermission('company', 'approve')
  approveCompany(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CompanyLifecycleReasonDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.approveCompany(id, dto.reason, userId);
  }

  @Post(':id/reject')
  @RequirePermission('company', 'reject')
  rejectCompany(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CompanyLifecycleReasonDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.changeLifecycleStatus(id, 'DRAFT', dto.reason, userId);
  }

  @Post(':id/suspend')
  @RequirePermission('company', 'suspend')
  suspendCompany(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CompanyLifecycleReasonDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.changeLifecycleStatus(id, 'SUSPENDED', dto.reason, userId);
  }

  @Post(':id/reactivate')
  @RequirePermission('company', 'reactivate')
  reactivateCompany(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CompanyLifecycleReasonDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.changeLifecycleStatus(id, 'ACTIVE', dto.reason, userId);
  }

  @Post(':id/close')
  @RequirePermission('company', 'close')
  closeCompany(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CompanyLifecycleReasonDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.service.changeLifecycleStatus(id, 'CLOSED', dto.reason, userId);
  }
}
