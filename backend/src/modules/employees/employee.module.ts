import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepartmentEntity, JobDesignationEntity, EmployeeEntity } from './entities/employee.entity.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { EmployeeController } from './employee.controller.js';
import { EmployeeService } from './employee.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([DepartmentEntity, JobDesignationEntity, EmployeeEntity])],
  controllers: [EmployeeController],
  providers: [EmployeeService, PermissionGuard],
  exports: [EmployeeService],
})
export class EmployeeModule {}
