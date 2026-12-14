import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { typeOrmConfig } from './database/typeorm.config.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

// Module imports
import { CompanyModule } from './modules/company/company.module.js';
import { RoleModule } from './modules/roles/role.module.js';
import { PermissionModule } from './modules/permissions/permission.module.js';
import { AuditModule } from './modules/audit/audit.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { InventoryProductionModule } from './modules/inventory-production/inventory-production.module.js';
import { QualityFinishedGoodsModule } from './modules/quality-finished-goods/quality-finished-goods.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { EmployeeModule } from './modules/employees/employee.module.js';
import { SystemConfigModule } from './modules/system-config/system-config.module.js';
import { FarmerModule } from './modules/farmers/farmer.module.js';
import { PaddyPricingModule } from './modules/paddy-pricing/paddy-pricing.module.js';
import { ProcurementModule } from './modules/procurement/procurement.module.js';
import { FarmerSettlementModule } from './modules/farmer-settlements/farmer-settlement.module.js';
import { DryingCostingByProductsModule } from './modules/drying-costing-byproducts/drying-costing-byproducts.module.js';
import { CommercialMasterModule } from './modules/commercial-master/commercial-master.module.js';
import { SalesCreditModule } from './modules/sales-credit/sales-credit.module.js';
import { FinanceModule } from './modules/finance/finance.module.js';
import { OperationsSupportModule } from './modules/operations-support/operations-support.module.js';
import { HrPlanningModule } from './modules/hr-planning/hr-planning.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(typeOrmConfig),
    CompanyModule,
    RoleModule,
    PermissionModule,
    AuditModule,
    AuthModule,
    InventoryProductionModule,
    QualityFinishedGoodsModule,
    DashboardModule,
    EmployeeModule,
    SystemConfigModule,
    FarmerModule,
    PaddyPricingModule,
    ProcurementModule,
    FarmerSettlementModule,
    DryingCostingByProductsModule,
    CommercialMasterModule,
    SalesCreditModule,
    FinanceModule,
    OperationsSupportModule,
    HrPlanningModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
