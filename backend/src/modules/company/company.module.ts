import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CompanyEntity, MillEntity, BranchEntity, WarehouseEntity } from './entities/company.entity.js';
import { CompanyService } from './company.service.js';
import { CompanyController } from './company.controller.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([CompanyEntity, MillEntity, BranchEntity, WarehouseEntity])],
  providers: [CompanyService, PermissionGuard],
  controllers: [CompanyController],
  exports: [CompanyService],
})
export class CompanyModule {}
