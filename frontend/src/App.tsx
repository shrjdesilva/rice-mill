import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { useAuthStore } from './hooks/useAuthStore';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CompaniesPage = lazy(() => import('./pages/CompaniesPage'));
const MillsPage = lazy(() => import('./pages/MillsPage'));
const WarehousesBranchesPage = lazy(() => import('./pages/WarehousesBranchesPage'));
const EmployeesPage = lazy(() => import('./pages/EmployeesPage'));
const RolesPage = lazy(() => import('./pages/RolesPage'));
const AuditPage = lazy(() => import('./pages/AuditPage'));
const SystemConfigPage = lazy(() => import('./pages/SystemConfigPage'));
const FarmersPage = lazy(() => import('./pages/FarmersPage'));
const PaddyVarietiesPricingPage = lazy(() => import('./pages/PaddyVarietiesPricingPage'));
const ProcurementPage = lazy(() => import('./pages/ProcurementPage'));
const FarmerSettlementsPage = lazy(() => import('./pages/FarmerSettlementsPage'));
const PaddyInventoryPage = lazy(() => import('./pages/PaddyInventoryPage'));
const ProductionBatchesPage = lazy(() => import('./pages/ProductionBatchesPage'));
const FinishedGoodsQualityPage = lazy(() => import('./pages/FinishedGoodsQualityPage'));
const DryingCostingByProductsPage = lazy(() => import('./pages/DryingCostingByProductsPage'));
const CommercialMasterPage = lazy(() => import('./pages/CommercialMasterPage'));
const SalesCreditPage = lazy(() => import('./pages/SalesCreditPage'));
const FinanceBiPage = lazy(() => import('./pages/FinanceBiPage'));
const OperationsSupportPage = lazy(() => import('./pages/OperationsSupportPage'));
const HrAndPlanningPage = lazy(() => import('./pages/HrAndPlanningPage'));
const UserAccessManagementPage = lazy(() => import('./pages/UserAccessManagementPage'));
const SystemAdminDashboardPage = lazy(() => import('./pages/SystemAdminDashboardPage'));
const OperationsDashboardPage = lazy(() => import('./pages/OperationsDashboardPage'));

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

function PermissionRoute({
  module,
  action,
  children,
}: {
  module: string;
  action: string;
  children: React.ReactNode;
}) {
  const { isAuthenticated, user, isLoading, hasPermission } = useAuthStore();

  if (isAuthenticated && (!user || isLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-600 text-sm">
        Loading workspace permissions...
      </div>
    );
  }

  return hasPermission(module, action) ? <>{children}</> : <Navigate to="/dashboard" replace />;
}

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-600 text-sm">
      Loading module...
    </div>
  );
}

function App() {
  const { loadUser, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      loadUser().catch(() => {
        // Handled by auth store / interceptor
      });
    }
  }, [isAuthenticated, loadUser]);

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <DashboardPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/system-admin"
            element={
              <PrivateRoute>
                <PermissionRoute module="system_admin" action="view">
                  <SystemAdminDashboardPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/operations"
            element={
              <PrivateRoute>
                <PermissionRoute module="operations_dashboard" action="view">
                  <OperationsDashboardPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/companies"
            element={
              <PrivateRoute>
                <PermissionRoute module="system_admin" action="view">
                  <CompaniesPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/mills"
            element={
              <PrivateRoute>
                <PermissionRoute module="system_admin" action="view">
                  <MillsPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/warehouses"
            element={
              <PrivateRoute>
                <PermissionRoute module="system_admin" action="view">
                  <WarehousesBranchesPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/system-config"
            element={
              <PrivateRoute>
                <PermissionRoute module="system_admin" action="view">
                  <SystemConfigPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/employees"
            element={
              <PrivateRoute>
                <PermissionRoute module="employees" action="view">
                  <EmployeesPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/roles"
            element={
              <PrivateRoute>
                <PermissionRoute module="system_admin" action="view">
                  <RolesPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/audit"
            element={
              <PrivateRoute>
                <PermissionRoute module="audit" action="view">
                  <AuditPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/farmers"
            element={
              <PrivateRoute>
                <PermissionRoute module="procurement" action="view">
                  <FarmersPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/paddy-pricing"
            element={
              <PrivateRoute>
                <PermissionRoute module="procurement" action="view">
                  <PaddyVarietiesPricingPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/procurement"
            element={
              <PrivateRoute>
                <PermissionRoute module="procurement" action="view">
                  <ProcurementPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/farmer-settlements"
            element={
              <PrivateRoute>
                <PermissionRoute module="procurement" action="view">
                  <FarmerSettlementsPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/paddy-inventory"
            element={
              <PrivateRoute>
                <PermissionRoute module="operations_dashboard" action="view">
                  <PermissionRoute module="inventory" action="view">
                    <PaddyInventoryPage />
                  </PermissionRoute>
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/production-batches"
            element={
              <PrivateRoute>
                <PermissionRoute module="operations_dashboard" action="view">
                  <PermissionRoute module="inventory" action="view">
                    <PermissionRoute module="production" action="view">
                      <ProductionBatchesPage />
                    </PermissionRoute>
                  </PermissionRoute>
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/finished-goods-quality"
            element={
              <PrivateRoute>
                <PermissionRoute module="operations_dashboard" action="view">
                  <PermissionRoute module="production" action="view">
                    <PermissionRoute module="finished_goods" action="view">
                      <FinishedGoodsQualityPage />
                    </PermissionRoute>
                  </PermissionRoute>
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/drying-costing-byproducts"
            element={
              <PrivateRoute>
                <PermissionRoute module="production" action="view">
                  <DryingCostingByProductsPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/operations-support"
            element={
              <PrivateRoute>
                <PermissionRoute module="production" action="view">
                  <OperationsSupportPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/commercial"
            element={
              <PrivateRoute>
                <PermissionRoute module="sales" action="view">
                  <CommercialMasterPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/sales-credit"
            element={
              <PrivateRoute>
                <PermissionRoute module="sales" action="view">
                  <SalesCreditPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/finance"
            element={
              <PrivateRoute>
                <PermissionRoute module="finance" action="view">
                  <FinanceBiPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/hr-planning"
            element={
              <PrivateRoute>
                <PermissionRoute module="production" action="view">
                  <HrAndPlanningPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route
            path="/user-access"
            element={
              <PrivateRoute>
                <PermissionRoute module="system_admin" action="view">
                  <UserAccessManagementPage />
                </PermissionRoute>
              </PrivateRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
