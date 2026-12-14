import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoleEntity, PermissionEntity, UserRoleEntity, ApprovalAuthorityEntity } from './entities/role.entity.js';
import { UserEntity } from '../auth/entities/user.entity.js';
import { RoleService } from './role.service.js';
import { RoleController } from './role.controller.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([RoleEntity, PermissionEntity, UserRoleEntity, ApprovalAuthorityEntity, UserEntity])],
  providers: [RoleService, PermissionGuard],
  controllers: [RoleController],
  exports: [RoleService],
})
export class RoleModule {}
