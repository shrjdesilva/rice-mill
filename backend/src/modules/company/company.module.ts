import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module.js';
import { CompanyEntity, MillEntity, BranchEntity, WarehouseEntity } from './entities/company.entity.js';
import {
  CompanyAddressEntity,
  CompanyApprovalRequestEntity,
  CompanyBrandingEntity,
  CompanyBusinessActivityEntity,
  CompanyContactEntity,
  CompanyDirectorEntity,
  CompanyDocumentEntity,
  CompanyDocumentVersionEntity,
  CompanyFinancialSettingsEntity,
  CompanyLegalDetailsEntity,
  CompanyOwnershipHistoryEntity,
  CompanyShareholderEntity,
  CompanyStatusHistoryEntity,
} from './entities/company-profile.entity.js';
import { CompanyService } from './company.service.js';
import { CompanyManagementService } from './company-management.service.js';
import { CompanyController } from './company.controller.js';
import { CompanyManagementController } from './company-management.controller.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CompanyEntity,
      MillEntity,
      BranchEntity,
      WarehouseEntity,
      CompanyLegalDetailsEntity,
      CompanyAddressEntity,
      CompanyContactEntity,
      CompanyDirectorEntity,
      CompanyShareholderEntity,
      CompanyOwnershipHistoryEntity,
      CompanyDocumentEntity,
      CompanyDocumentVersionEntity,
      CompanyBrandingEntity,
      CompanyBusinessActivityEntity,
      CompanyFinancialSettingsEntity,
      CompanyStatusHistoryEntity,
      CompanyApprovalRequestEntity,
    ]),
    AuditModule,
  ],
  providers: [CompanyService, CompanyManagementService, PermissionGuard],
  controllers: [CompanyController, CompanyManagementController],
  exports: [CompanyService, CompanyManagementService],
})
export class CompanyModule {}
