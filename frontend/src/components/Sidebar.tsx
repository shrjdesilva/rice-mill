import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../hooks/useAuthStore';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, hasPermission } = useAuthStore();

  const groups: NavGroup[] = [
    {
      heading: 'Command',
      items: [
        { path: '/dashboard', label: 'Executive Center', icon: '✦' },
        ...(hasPermission('operations_dashboard', 'view')
          ? [{ path: '/operations', label: 'Mill Operations', icon: '▦' }]
          : []),
        ...(hasPermission('finance', 'view')
          ? [{ path: '/finance', label: 'Finance & BI', icon: '◈' }]
          : []),
      ],
    },
    {
      heading: 'Paddy & Procurement',
      items: [
        ...(hasPermission('procurement', 'view')
          ? [
              { path: '/farmers', label: 'Farmers & Farms', icon: '🌾' },
              { path: '/paddy-pricing', label: 'Varieties & Pricing', icon: '⚖️' },
              { path: '/procurement', label: 'Procurement & Fleet', icon: '🚛' },
              { path: '/farmer-settlements', label: 'Farmer Settlements', icon: '🪙' },
            ]
          : []),
      ],
    },
    {
      heading: 'Milling & Plant',
      items: [
        ...(hasPermission('operations_dashboard', 'view') && hasPermission('inventory', 'view')
          ? [{ path: '/paddy-inventory', label: 'Paddy Inventory', icon: '📦' }]
          : []),
        ...(hasPermission('operations_dashboard', 'view') &&
        hasPermission('inventory', 'view') &&
        hasPermission('production', 'view')
          ? [{ path: '/production-batches', label: 'Production Batches', icon: '⚙️' }]
          : []),
        ...(hasPermission('operations_dashboard', 'view') &&
        hasPermission('production', 'view') &&
        hasPermission('finished_goods', 'view')
          ? [{ path: '/finished-goods-quality', label: 'Finished Goods & QC', icon: '✓' }]
          : []),
        ...(hasPermission('production', 'view')
          ? [
              { path: '/drying-costing-byproducts', label: 'Drying, Cost & By-Prod', icon: '🔥' },
              { path: '/operations-support', label: 'Suppliers, Maint & Util', icon: '🔧' },
              { path: '/hr-planning', label: 'HR, Payroll & Planning', icon: '📅' },
            ]
          : []),
      ],
    },
    {
      heading: 'Commercial & Sales',
      items: [
        ...(hasPermission('sales', 'view')
          ? [
              { path: '/commercial', label: 'Products, Shops & Field', icon: '🏪' },
              { path: '/sales-credit', label: 'Sales, Returns & Credit', icon: '🧾' },
            ]
          : []),
      ],
    },
    {
      heading: 'Governance & Admin',
      items: [
        ...(hasPermission('audit', 'view')
          ? [{ path: '/audit', label: 'Audit & Approvals', icon: '🛡️' }]
          : []),
        ...(hasPermission('employees', 'view')
          ? [{ path: '/employees', label: 'Employees & HR', icon: '👥' }]
          : []),
        ...(hasPermission('system_admin', 'view')
          ? [
              { path: '/system-admin', label: 'System Admin', icon: '⚡' },
              { path: '/companies', label: 'Companies', icon: '🏛️' },
              { path: '/mills', label: 'Mills', icon: '🏭' },
              { path: '/warehouses', label: 'Branches & Warehouses', icon: '🏗️' },
              { path: '/roles', label: 'Roles & Permissions', icon: '🗝️' },
              { path: '/user-access', label: 'Users & Delegations', icon: '🔐' },
              { path: '/system-config', label: 'System Config', icon: '🛠️' },
            ]
          : []),
      ],
    },
  ].filter((g) => g.items.length > 0);

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex shrink-0">
      {isOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-30 bg-stone-950/50 backdrop-blur-xs md:hidden"
        />
      )}
      <aside
        className={`${
          isOpen ? 'translate-x-0 md:w-64' : '-translate-x-full md:translate-x-0 md:w-20'
        } fixed inset-y-0 left-0 z-40 flex h-screen w-64 flex-col bg-gradient-to-b from-[#03261d] via-[#04392c] to-[#064e3b] text-emerald-50 shadow-2xl border-r border-emerald-900/60 transition-all duration-300 md:sticky md:top-0`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-emerald-800/70">
          <Link
            to="/dashboard"
            className={`flex items-center gap-3 ${!isOpen && 'justify-center w-full'}`}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-lg text-[#03261d] font-bold shadow-md shadow-amber-950/30">
              🌾
            </div>
            {isOpen && (
              <div className="leading-tight">
                <div className="font-bold text-base tracking-tight text-white">Ceylon Grain</div>
                <div className="text-[11px] font-medium uppercase tracking-widest text-amber-300/90">
                  Rice Mill ERP
                </div>
              </div>
            )}
          </Link>
          {isOpen && (
            <button
              onClick={() => setIsOpen(false)}
              className="text-emerald-300 transition hover:text-amber-300 md:hidden"
              title="Close sidebar"
            >
              ✕
            </button>
          )}
        </div>

        {/* Categorized Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {groups.map((group) => (
            <div key={group.heading}>
              {isOpen && (
                <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300/75">
                  {group.heading}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => {
                        if (!window.matchMedia('(min-width: 768px)').matches) setIsOpen(false);
                      }}
                      className={`group flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                        active
                          ? 'bg-emerald-800/80 text-amber-50 font-semibold border-l-[3px] border-amber-400 shadow-sm'
                          : 'text-emerald-100/80 hover:bg-emerald-800/45 hover:text-white border-l-[3px] border-transparent'
                      } ${!isOpen ? 'justify-center px-2' : ''}`}
                      title={item.label}
                    >
                      <span className={`text-base leading-none ${active ? 'text-amber-300' : 'opacity-85 group-hover:opacity-100'}`}>
                        {item.icon}
                      </span>
                      {isOpen && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Controls */}
        <div className="p-3 border-t border-emerald-800/70 space-y-1.5 bg-[#022018]/60">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="hidden md:flex w-full items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-emerald-200/80 hover:bg-emerald-800/50 hover:text-white transition"
            title={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <span>{isOpen ? '◀' : '▶'}</span>
            {isOpen && <span>Collapse Menu</span>}
          </button>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-amber-200/90 hover:bg-red-950/60 hover:text-red-200 transition ${
              !isOpen ? 'justify-center' : ''
            }`}
            title="Sign Out"
          >
            <span className="text-base">⎋</span>
            {isOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Menu Trigger */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed left-3 top-3.5 z-50 rounded-lg bg-[#04392c] px-2.5 py-2 text-amber-300 shadow-lg border border-emerald-700/60 transition hover:bg-[#064e3b] md:hidden"
          aria-label="Open navigation"
        >
          ☰
        </button>
      )}
    </div>
  );
}
