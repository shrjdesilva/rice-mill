import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './hooks/useAuthStore';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CompaniesPage from './pages/CompaniesPage';
import MillsPage from './pages/MillsPage';
import WarehousesBranchesPage from './pages/WarehousesBranchesPage';
import EmployeesPage from './pages/EmployeesPage';
import RolesPage from './pages/RolesPage';
import AuditPage from './pages/AuditPage';
import SystemConfigPage from './pages/SystemConfigPage';
import FarmersPage from './pages/FarmersPage';
import PaddyVarietiesPricingPage from './pages/PaddyVarietiesPricingPage';
import ProcurementPage from './pages/ProcurementPage';
import FarmerSettlementsPage from './pages/FarmerSettlementsPage';
import DryingCostingByProductsPage from './pages/DryingCostingByProductsPage';
import CommercialMasterPage from './pages/CommercialMasterPage';
import SalesCreditPage from './pages/SalesCreditPage';
import FinanceBiPage from './pages/FinanceBiPage';
import PaddyInventoryPage from './pages/PaddyInventoryPage';
import ProductionBatchesPage from './pages/ProductionBatchesPage';
import FinishedGoodsQualityPage from './pages/FinishedGoodsQualityPage';
import SystemAdminDashboardPage from './pages/SystemAdminDashboardPage';
import OperationsDashboardPage from './pages/OperationsDashboardPage';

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

  // Wait for /auth/me to hydrate user roles on page refresh before redirecting
  if (isAuthenticated && (!user || isLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-600 text-sm">
        Loading workspace permissions...
      </div>
    );
  }

  return hasPermission(module, action) ? <>{children}</> : <Navigate to="/dashboard" replace />;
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
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
