import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  RoleEntity,
  PermissionEntity,
  UserRoleEntity,
  ApprovalAuthorityEntity,
} from './entities/role.entity.js';
import {
  EmployeeDataScopeEntity,
  EmployeePermissionOverrideEntity,
  PermissionAuditLogEntity,
  PermissionConflictEntity,
  PermissionDelegationEntity,
  RoleTemplateEntity,
} from './entities/rbac-enterprise.entity.js';
import { UserEntity } from '../auth/entities/user.entity.js';
import { RoleService } from './role.service.js';
import { RbacEnterpriseService } from './rbac-enterprise.service.js';
import { RoleController } from './role.controller.js';
import { RbacEnterpriseController } from './rbac-enterprise.controller.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RoleEntity,
      PermissionEntity,
      UserRoleEntity,
      ApprovalAuthorityEntity,
      UserEntity,
      EmployeePermissionOverrideEntity,
      EmployeeDataScopeEntity,
      RoleTemplateEntity,
      PermissionDelegationEntity,
      PermissionConflictEntity,
      PermissionAuditLogEntity,
    ]),
  ],
  providers: [RoleService, RbacEnterpriseService, PermissionGuard],
  controllers: [RoleController, RbacEnterpriseController],
  exports: [RoleService, RbacEnterpriseService],
})
export class RoleModule {}
