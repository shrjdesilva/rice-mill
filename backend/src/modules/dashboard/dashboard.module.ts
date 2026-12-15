import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { M10IntelligenceController } from './m10-intelligence.controller.js';
import { M10IntelligenceService } from './m10-intelligence.service.js';
import { UserMillAccessEntity } from './entities/user-mill-access.entity.js';
import {
  M10DashboardLayoutEntity,
  M10NotificationEntity,
  M10NotificationRuleEntity,
  M10ScheduledReportEntity,
  M10UserNotificationPrefEntity,
} from './entities/m10-intelligence.entity.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserMillAccessEntity,
      M10NotificationEntity,
      M10NotificationRuleEntity,
      M10UserNotificationPrefEntity,
      M10DashboardLayoutEntity,
      M10ScheduledReportEntity,
    ]),
  ],
  controllers: [DashboardController, M10IntelligenceController],
  providers: [DashboardService, M10IntelligenceService, PermissionGuard],
  exports: [M10IntelligenceService],
})
export class DashboardModule {}
