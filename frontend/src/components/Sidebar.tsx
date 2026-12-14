import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../hooks/useAuthStore';

interface NavItem {
  code: string;
  path: string;
  label: string;
  icon: string;
}

interface NavGroup {
  id: string;
  heading: string;
  items: NavItem[];
}

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const [filter, setFilter] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, hasPermission } = useAuthStore();

  const currentFull = `${location.pathname}${location.search}`;

  const groups: NavGroup[] = useMemo(
    () =>
      [
        {
          id: 'A',
          heading: 'A. Company & System',
          items: [
            ...(hasPermission('system_admin', 'view')
              ? [
                  { code: 'M01', path: '/companies', label: 'Company Management', icon: '🏛️' },
                  { code: 'M02', path: '/mills', label: 'Mill & Branch', icon: '🏭' },
                  { code: 'M03', path: '/warehouses', label: 'Warehouse & Location', icon: '🏗️' },
                ]
              : []),
            ...(hasPermission('employees', 'view')
              ? [{ code: 'M04', path: '/employees', label: 'Employee & HR', icon: '👥' }]
              : []),
            ...(hasPermission('system_admin', 'view')
              ? [
                  { code: 'M05', path: '/user-access?tab=users', label: 'User & Auth', icon: '🔐' },
                  { code: 'M06', path: '/roles', label: 'Roles & Permissions', icon: '🗝️' },
                ]
              : []),
            ...(hasPermission('audit', 'view')
              ? [
                  { code: 'M07', path: '/audit?tab=approvals', label: 'Approval & Authority', icon: '✅' },
                  { code: 'M08', path: '/audit?tab=logs', label: 'Audit & Security', icon: '🛡️' },
                ]
              : []),
            ...(hasPermission('system_admin', 'view')
              ? [{ code: 'M09', path: '/system-config', label: 'System Config', icon: '🛠️' }]
              : []),
            { code: 'M10', path: '/dashboard', label: 'Dashboard & Alerts', icon: '✦' },
          ],
        },
        {
          id: 'B',
          heading: 'B. Farmer & Procurement',
          items: [
            ...(hasPermission('procurement', 'view')
              ? [
                  { code: 'M11', path: '/farmers', label: 'Farmer & Farm', icon: '🌾' },
                  { code: 'M12', path: '/paddy-pricing', label: 'Variety & Pricing', icon: '⚖️' },
                  { code: 'M13', path: '/procurement?tab=purchases', label: 'Paddy Procurement', icon: '🧾' },
                  { code: 'M14', path: '/procurement?tab=weighbridge', label: 'Weighbridge & HW', icon: '⚖️' },
                  { code: 'M15', path: '/procurement?tab=fleet', label: 'Transport & Fleet', icon: '🚛' },
                  { code: 'M16', path: '/farmer-settlements', label: 'Farmer Payment', icon: '🪙' },
                  { code: 'M17', path: '/operations-support?tab=suppliers', label: 'Supplier & PO', icon: '🤝' },
                ]
              : []),
          ],
        },
        {
          id: 'C',
          heading: 'C. Mill Operations',
          items: [
            ...(hasPermission('inventory', 'view')
              ? [{ code: 'M18', path: '/paddy-inventory', label: 'Paddy Warehouse', icon: '📦' }]
              : []),
            ...(hasPermission('production', 'view')
              ? [
                  { code: 'M19', path: '/drying-costing-byproducts?tab=drying', label: 'Drying & Prep', icon: '🔥' },
                  { code: 'M20', path: '/production-batches', label: 'Milling Production', icon: '⚙️' },
                  { code: 'M21', path: '/hr-planning?tab=planning', label: 'Production Planning', icon: '📅' },
                ]
              : []),
            ...(hasPermission('finished_goods', 'view')
              ? [{ code: 'M22', path: '/finished-goods-quality?tab=dispositions', label: 'Quality & Lab', icon: '🔬' }]
              : []),
            ...(hasPermission('production', 'view')
              ? [{ code: 'M23', path: '/drying-costing-byproducts?tab=byproducts', label: 'By-product Mgmt', icon: '🌿' }]
              : []),
            ...(hasPermission('finished_goods', 'view')
              ? [{ code: 'M24', path: '/finished-goods-quality?tab=advanced_packaging', label: 'Finished Goods & Pack', icon: '📦' }]
              : []),
            ...(hasPermission('operations_dashboard', 'view')
              ? [{ code: 'M25', path: '/operations', label: 'Stock & Inventory', icon: '▦' }]
              : []),
            ...(hasPermission('production', 'view')
              ? [
                  { code: 'M26', path: '/operations-support?tab=maintenance', label: 'Machine & Maint.', icon: '🔧' },
                  { code: 'M27', path: '/operations-support?tab=utilities', label: 'Utilities & Energy', icon: '⚡' },
                ]
              : []),
          ],
        },
        {
          id: 'D',
          heading: 'D. Sales & Distribution',
          items: [
            ...(hasPermission('sales', 'view')
              ? [
                  { code: 'M28', path: '/commercial?tab=products', label: 'Product & Brand', icon: '🏷️' },
                  { code: 'M29', path: '/commercial?tab=shops', label: 'Shop & Customer', icon: '🏪' },
                  { code: 'M30', path: '/commercial?tab=visits', label: 'Field Sales & Rep', icon: '📍' },
                  { code: 'M31', path: '/sales-credit?tab=orders', label: 'Quotation & Order', icon: '📋' },
                  { code: 'M32', path: '/sales-credit?tab=invoices', label: 'Invoice & POS', icon: '🧾' },
                  { code: 'M33', path: '/sales-credit?tab=invoices&view=deliveries', label: 'Delivery & Dispatch', icon: '🚚' },
                  { code: 'M34', path: '/sales-credit?tab=returns', label: 'Returns & Rotation', icon: '🔄' },
                  { code: 'M35', path: '/sales-credit?tab=collections', label: 'Credit & Collections', icon: '💳' },
                ]
              : []),
          ],
        },
        {
          id: 'E',
          heading: 'E. Finance & BI',
          items: [
            ...(hasPermission('finance', 'view')
              ? [{ code: 'M36', path: '/finance', label: 'Finance, GL & BI', icon: '◈' }]
              : []),
          ],
        },
      ].filter((g) => g.items.length > 0),
    [hasPermission],
  );

  const normalizedFilter = filter.trim().toLowerCase();
  const visibleGroups = useMemo(() => {
    if (!normalizedFilter) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (i) =>
            i.code.toLowerCase().includes(normalizedFilter) ||
            i.label.toLowerCase().includes(normalizedFilter),
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, normalizedFilter]);

  const isItemActive = (itemPath: string) => {
    if (itemPath.includes('?')) {
      return currentFull === itemPath;
    }
    return location.pathname === itemPath && !location.search;
  };

  const toggleGroup = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
          isOpen ? 'translate-x-0 md:w-72' : '-translate-x-full md:translate-x-0 md:w-20'
        } fixed inset-y-0 left-0 z-40 flex h-screen w-72 flex-col bg-gradient-to-b from-[#03261d] via-[#04392c] to-[#064e3b] text-emerald-50 shadow-2xl border-r border-emerald-900/60 transition-all duration-300 md:sticky md:top-0`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-emerald-800/70">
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
                <div className="text-[10px] font-semibold uppercase tracking-widest text-amber-300/90">
                  M01–M36 Enterprise ERP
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

        {/* Quick Module Search */}
        {isOpen && (
          <div className="px-3 pt-3 pb-1">
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search M01–M36 modules..."
              className="w-full rounded-lg bg-[#022018]/70 border border-emerald-800/80 px-3 py-1.5 text-xs text-emerald-50 placeholder-emerald-300/50 focus:outline-none focus:border-amber-400"
            />
          </div>
        )}

        {/* Categorized M01-M36 Accordion Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-3">
          {visibleGroups.map((group) => {
            const isGroupCollapsed = !normalizedFilter && Boolean(collapsed[group.id]);
            return (
              <div key={group.id}>
                {isOpen && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-300/85 hover:text-amber-200 transition"
                  >
                    <span className="truncate">{group.heading}</span>
                    <span className="text-[9px] opacity-75">{isGroupCollapsed ? '▸' : '▾'}</span>
                  </button>
                )}
                {!isGroupCollapsed && (
                  <div className="mt-1 space-y-0.5">
                    {group.items.map((item) => {
                      const active = isItemActive(item.path);
                      return (
                        <Link
                          key={item.code}
                          to={item.path}
                          onClick={() => {
                            if (!window.matchMedia('(min-width: 768px)').matches) setIsOpen(false);
                          }}
                          className={`group flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                            active
                              ? 'bg-emerald-800/85 text-amber-50 font-semibold border-l-[3px] border-amber-400 shadow-xs'
                              : 'text-emerald-100/85 hover:bg-emerald-800/45 hover:text-white border-l-[3px] border-transparent'
                          } ${!isOpen ? 'justify-center px-2 py-2' : ''}`}
                          title={`${item.code} – ${item.label}`}
                        >
                          <span className="text-sm leading-none shrink-0">{item.icon}</span>
                          {isOpen && (
                            <span className="truncate flex items-center gap-1.5">
                              <span
                                className={`font-mono text-[10px] font-bold px-1 py-0.5 rounded ${
                                  active
                                    ? 'bg-amber-400/20 text-amber-300'
                                    : 'bg-emerald-950/60 text-emerald-300/80'
                                }`}
                              >
                                {item.code}
                              </span>
                              <span className="truncate">{item.label}</span>
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer Controls */}
        <div className="p-2.5 border-t border-emerald-800/70 space-y-1 bg-[#022018]/60">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="hidden md:flex w-full items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-emerald-200/80 hover:bg-emerald-800/50 hover:text-white transition"
            title={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <span>{isOpen ? '◀' : '▶'}</span>
            {isOpen && <span>Collapse Menu</span>}
          </button>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium text-amber-200/90 hover:bg-red-950/60 hover:text-red-200 transition ${
              !isOpen ? 'justify-center' : ''
            }`}
            title="Sign Out"
          >
            <span className="text-sm">⎋</span>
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
