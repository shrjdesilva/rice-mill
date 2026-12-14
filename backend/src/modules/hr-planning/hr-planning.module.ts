import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  EmployeeAttendanceEntity,
  EmployeeLeaveRequestEntity,
  PayrollRunEntity,
  ProductionScheduleEntity,
} from './entities/hr-planning.entity.js';
import {
  EmployeeAdvanceEntity,
  EmployeeDocumentEntity,
  EmployeeLoanEntity,
  EmployeePerformanceReviewEntity,
} from './entities/hr-extended.entity.js';
import { HrPlanningService } from './hr-planning.service.js';
import { HrExtendedService } from './hr-extended.service.js';
import { HrPlanningController } from './hr-planning.controller.js';
import { HrExtendedController } from './hr-extended.controller.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmployeeAttendanceEntity,
      EmployeeLeaveRequestEntity,
      PayrollRunEntity,
      ProductionScheduleEntity,
      EmployeeAdvanceEntity,
      EmployeeLoanEntity,
      EmployeePerformanceReviewEntity,
      EmployeeDocumentEntity,
    ]),
    AuthModule,
  ],
  controllers: [HrPlanningController, HrExtendedController],
  providers: [HrPlanningService, HrExtendedService],
  exports: [HrPlanningService, HrExtendedService],
})
export class HrPlanningModule {}
