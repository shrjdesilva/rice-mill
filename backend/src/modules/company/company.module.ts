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
import {
  EmployeeLocationAssignmentEntity,
  InterMillTransferEntity,
  MillBusinessConfigEntity,
  MillCapacityEntity,
  MillDepartmentEntity,
  MillInfrastructureEntity,
  MillOperatingScheduleEntity,
  MillShutdownRecordEntity,
  MillStatusHistoryEntity,
} from './entities/mill-branch.entity.js';
import {
  WarehouseAuditEntity,
  WarehouseBinEntity,
  WarehouseTransferEntity,
  WarehouseZoneEntity,
} from './entities/warehouse-location.entity.js';
import { CompanyService } from './company.service.js';
import { CompanyManagementService } from './company-management.service.js';
import { MillBranchService } from './mill-branch.service.js';
import { WarehouseLocationService } from './warehouse-location.service.js';
import { CompanyController } from './company.controller.js';
import { CompanyManagementController } from './company-management.controller.js';
import { MillBranchController } from './mill-branch.controller.js';
import { WarehouseLocationController } from './warehouse-location.controller.js';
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
      MillCapacityEntity,
      MillInfrastructureEntity,
      MillOperatingScheduleEntity,
      MillDepartmentEntity,
      EmployeeLocationAssignmentEntity,
      MillBusinessConfigEntity,
      MillStatusHistoryEntity,
      MillShutdownRecordEntity,
      InterMillTransferEntity,
      WarehouseZoneEntity,
      WarehouseBinEntity,
      WarehouseTransferEntity,
      WarehouseAuditEntity,
    ]),
    AuditModule,
  ],
  providers: [
    CompanyService,
    CompanyManagementService,
    MillBranchService,
    WarehouseLocationService,
    PermissionGuard,
  ],
  controllers: [
    CompanyController,
    CompanyManagementController,
    MillBranchController,
    WarehouseLocationController,
  ],
  exports: [CompanyService, CompanyManagementService, MillBranchService, WarehouseLocationService],
})
export class CompanyModule {}
