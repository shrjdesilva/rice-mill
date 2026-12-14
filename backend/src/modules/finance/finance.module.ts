import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  ChartOfAccountEntity,
  JournalEntryEntity,
  JournalLineEntity,
} from './entities/finance.entity.js';
import { FinanceService } from './finance.service.js';
import { FinanceController } from './finance.controller.js';
import { AuditModule } from '../audit/audit.module.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ChartOfAccountEntity,
      JournalEntryEntity,
      JournalLineEntity,
    ]),
    AuditModule,
  ],
  controllers: [FinanceController],
  providers: [FinanceService, PermissionGuard],
  exports: [FinanceService],
})
export class FinanceModule {}
