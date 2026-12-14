import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { UserMillAccessEntity } from './entities/user-mill-access.entity.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserMillAccessEntity])],
  controllers: [DashboardController],
  providers: [DashboardService, PermissionGuard],
})
export class DashboardModule {}
