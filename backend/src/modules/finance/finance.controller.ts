import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FinanceService } from './finance.service.js';
import {
  CreateAccountDto,
  CreateJournalEntryDto,
  ReverseJournalDto,
} from './dto/finance.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt.guard.js';
import { PermissionGuard } from '../auth/guards/permission.guard.js';
import { RequirePermission } from '../auth/decorators/permission.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Finance, Double-Entry Accounting & BI (M36)')
@ApiBearerAuth()
@Controller('api/v1/finance')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('accounts')
  @RequirePermission('finance', 'view')
  listAccounts(@CurrentUser('companyId') companyId: string) {
    return this.financeService.listAccounts(companyId);
  }

  @Post('accounts')
  @RequirePermission('finance', 'configure')
  createAccount(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateAccountDto,
  ) {
    return this.financeService.createAccount(companyId, userId, dto);
  }

  @Post('accounts/seed-starter')
  @RequirePermission('finance', 'configure')
  seedStarterCoa(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.financeService.seedStarterCoa(companyId, userId);
  }

  @Get('journals')
  @RequirePermission('finance', 'view')
  listJournals(@CurrentUser('companyId') companyId: string) {
    return this.financeService.listJournalEntries(companyId);
  }

  @Post('journals')
  @RequirePermission('finance', 'post')
  createJournal(
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateJournalEntryDto,
  ) {
    return this.financeService.createJournalEntry(companyId, userId, dto);
  }

  @Post('journals/:id/post')
  @RequirePermission('finance', 'approve')
  postJournal(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.financeService.postJournalEntry(id, companyId, userId);
  }

  @Post('journals/:id/reverse')
  @RequirePermission('finance', 'approve')
  reverseJournal(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('userId') userId: string,
    @Body() dto: ReverseJournalDto,
  ) {
    return this.financeService.reverseJournalEntry(id, companyId, userId, dto.reason);
  }

  @Get('statements')
  @RequirePermission('finance', 'view')
  getFinancialStatements(@CurrentUser('companyId') companyId: string) {
    return this.financeService.getFinancialStatements(companyId);
  }

  @Get('bi-overview')
  @RequirePermission('finance', 'view')
  getBiOverview(@CurrentUser('companyId') companyId: string) {
    return this.financeService.getManagementBiOverview(companyId);
  }
}
