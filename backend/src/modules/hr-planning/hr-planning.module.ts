import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  EmployeeAttendanceEntity,
  EmployeeLeaveRequestEntity,
  PayrollRunEntity,
  ProductionScheduleEntity,
} from './entities/hr-planning.entity.js';
import { HrPlanningService } from './hr-planning.service.js';
import { HrPlanningController } from './hr-planning.controller.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmployeeAttendanceEntity,
      EmployeeLeaveRequestEntity,
      PayrollRunEntity,
      ProductionScheduleEntity,
    ]),
    AuthModule,
  ],
  controllers: [HrPlanningController],
  providers: [HrPlanningService],
  exports: [HrPlanningService],
})
export class HrPlanningModule {}
