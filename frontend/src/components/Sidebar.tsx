import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../hooks/useAuthStore';

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, hasPermission } = useAuthStore();

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    ...(hasPermission('system_admin', 'view')
      ? [
          { path: '/system-admin', label: 'System Admin', icon: '⚙️' },
          { path: '/companies', label: 'Companies', icon: '🏢' },
          { path: '/mills', label: 'Mills', icon: '🏭' },
          { path: '/warehouses', label: 'Branches & Warehouses', icon: '🏗️' },
          { path: '/roles', label: 'Roles & Permissions', icon: '🔐' },
          { path: '/system-config', label: 'System Config', icon: '🛠️' },
        ]
      : []),
    ...(hasPermission('audit', 'view')
      ? [{ path: '/audit', label: 'Audit & Approvals', icon: '📋' }]
      : []),
    ...(hasPermission('employees', 'view')
      ? [{ path: '/employees', label: 'Employees', icon: '👥' }]
      : []),
    ...(hasPermission('procurement', 'view')
      ? [
          { path: '/farmers', label: 'Farmers & Farms', icon: '👨‍🌾' },
          { path: '/paddy-pricing', label: 'Varieties & Pricing', icon: '🏷️' },
          { path: '/procurement', label: 'Procurement & Fleet', icon: '🚛' },
          { path: '/farmer-settlements', label: 'Farmer Settlements', icon: '💵' },
        ]
      : []),
    ...(hasPermission('operations_dashboard', 'view')
      ? [{ path: '/operations', label: 'Operations', icon: '▦' }]
      : []),
    ...(hasPermission('operations_dashboard', 'view') && hasPermission('inventory', 'view')
      ? [{ path: '/paddy-inventory', label: 'Paddy Inventory', icon: '🌾' }]
      : []),
    ...(hasPermission('operations_dashboard', 'view') &&
    hasPermission('inventory', 'view') &&
    hasPermission('production', 'view')
      ? [{ path: '/production-batches', label: 'Production Batches', icon: '⚙️' }]
      : []),
    ...(hasPermission('operations_dashboard', 'view') &&
    hasPermission('production', 'view') &&
    hasPermission('finished_goods', 'view')
      ? [{ path: '/finished-goods-quality', label: 'Finished Goods & QC', icon: '📦' }]
      : []),
    ...(hasPermission('production', 'view')
      ? [
          { path: '/drying-costing-byproducts', label: 'Drying, Cost & By-Prod', icon: '🔥' },
          { path: '/operations-support', label: 'Suppliers, Maint & Util', icon: '🔧' },
          { path: '/hr-planning', label: 'HR, Payroll & Planning', icon: '📅' },
        ]
      : []),
    ...(hasPermission('sales', 'view')
      ? [
          { path: '/commercial', label: 'Products, Shops & Field', icon: '🏪' },
          { path: '/sales-credit', label: 'Sales, Returns & Credit', icon: '🧾' },
        ]
      : []),
    ...(hasPermission('system_admin', 'view')
      ? [{ path: '/user-access', label: 'Users & Delegations', icon: '🔐' }]
      : []),
    ...(hasPermission('finance', 'view')
      ? [{ path: '/finance', label: 'Finance & BI', icon: '📒' }]
      : []),
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex">
      {/* Sidebar */}
      {isOpen && <button aria-label="Close navigation" onClick={() => setIsOpen(false)} className="fixed inset-0 z-30 bg-slate-950/40 md:hidden" />}
      <div
        className={`${
          isOpen ? 'translate-x-0 md:w-64' : '-translate-x-full md:translate-x-0 md:w-20'
        } fixed inset-y-0 left-0 z-40 flex min-h-screen w-64 flex-col bg-gradient-to-b from-indigo-950 to-indigo-900 text-white shadow-xl transition-all duration-300 md:relative`}
      >
        {/* Logo Section */}
        <div className="flex items-center justify-between p-4 border-b border-indigo-700">
          <div className={`flex items-center gap-3 ${!isOpen && 'justify-center w-full'}`}>
            <div className="text-2xl">🌾</div>
            {isOpen && <span className="font-bold text-lg">Rice Mill</span>}
          </div>
          {isOpen && (
            <button
              onClick={() => setIsOpen(false)}
              className="text-indigo-300 transition hover:text-white md:hidden"
              title="Close sidebar"
            >
              ✕
            </button>
          )}
        </div>

        {/* Menu Items */}
        <nav className="flex-1 py-6 px-4 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => {
                if (!window.matchMedia('(min-width: 768px)').matches) setIsOpen(false);
              }}
              className={`flex items-center gap-4 px-4 py-3 rounded-lg transition ${
                isActive(item.path)
                  ? 'bg-indigo-700 text-white shadow-lg'
                  : 'text-indigo-100 hover:bg-indigo-700 hover:text-white'
              }`}
              title={item.label}
            >
              <span className="text-xl">{item.icon}</span>
              {isOpen && <span className="font-medium">{item.label}</span>}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-indigo-700 space-y-2">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="w-full flex items-center justify-center gap-4 px-4 py-2 rounded-lg text-indigo-100 hover:bg-indigo-700 transition"
            title="Toggle sidebar"
          >
            <span className="hidden text-xl md:inline">{isOpen ? '◄' : '►'}</span>
            <span className="text-xl md:hidden">☰</span>
            {isOpen && <span className="text-sm">Collapse</span>}
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-4 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white transition font-medium"
            title="Logout"
          >
            <span className="text-xl">🚪</span>
            {isOpen && <span>Logout</span>}
          </button>
        </div>
      </div>

      {/* Toggle Button When Closed */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed left-0 top-4 z-50 rounded-r-lg bg-indigo-900 p-2 text-white transition hover:bg-indigo-800 md:hidden"
          aria-label="Open navigation"
        >
          ☰
        </button>
      )}
    </div>
  );
}
