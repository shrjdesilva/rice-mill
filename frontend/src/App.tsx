import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './hooks/useAuthStore';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CompaniesPage from './pages/CompaniesPage';
import MillsPage from './pages/MillsPage';
import EmployeesPage from './pages/EmployeesPage';
import RolesPage from './pages/RolesPage';
import AuditPage from './pages/AuditPage';
import PaddyInventoryPage from './pages/PaddyInventoryPage';
import ProductionBatchesPage from './pages/ProductionBatchesPage';
import FinishedGoodsQualityPage from './pages/FinishedGoodsQualityPage';
import SystemAdminDashboardPage from './pages/SystemAdminDashboardPage';
import OperationsDashboardPage from './pages/OperationsDashboardPage';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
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
  const hasPermission = useAuthStore((state) => state.hasPermission(module, action));
  return hasPermission ? <>{children}</> : <Navigate to="/dashboard" replace />;
}

function App() {
  const { loadUser, isAuthenticated } = useAuthStore();

  useEffect(() => {
    // Load user on mount if already authenticated
    if (isAuthenticated) {
      loadUser().catch(() => {
        // User not found or token invalid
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
              <AuditPage />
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
        <Route path="/" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
