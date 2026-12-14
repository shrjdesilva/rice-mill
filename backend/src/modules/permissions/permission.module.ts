import { Controller, Get, Post, Param, Query, UseGuards } from '@nestjs/common';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionEntity } from '../roles/entities/role.entity.js';
import { PermissionService } from './permission.service.js';
import { ListPermissionsDto } from './dto/permission.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';

@Controller('api/v1/permissions')
@UseGuards(JwtAuthGuard, PermissionGuard)
@RequirePermission('system_admin', 'view')
export class PermissionController {
  constructor(private permissionService: PermissionService) {}

  @Get()
  async listPermissions(@Query() filters?: ListPermissionsDto) {
    return this.permissionService.listPermissions(filters);
  }

  @Get('all')
  async getAllPermissions() {
    return this.permissionService.getAllPermissions();
  }

  @Get(':id')
  async getPermission(@Param('id') id: string) {
    return this.permissionService.getPermissionById(id);
  }

  @Get('module/:module')
  async getPermissionsByModule(@Param('module') module: string) {
    return this.permissionService.getPermissionsByModule(module);
  }

  @Post('seed')
  async seedPermissions() {
    await this.permissionService.seedDefaultPermissions();
    return { message: 'Default permissions seeded' };
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([PermissionEntity])],
  providers: [PermissionService, PermissionGuard],
  controllers: [PermissionController],
  exports: [PermissionService],
})
export class PermissionModule {}
