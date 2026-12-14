import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { Toast, useToast } from '../components/Toast';
import { M01CompanyAPI } from '../services/endpoints';

type ProfileTab =
  | 'overview'
  | 'legal'
  | 'governance'
  | 'documents'
  | 'branding'
  | 'financial'
  | 'audit';

export default function CompaniesPage() {
  const { toasts, addToast, removeToast } = useToast();

  const [dashboard, setDashboard] = useState<any>(null);
  const [directory, setDirectory] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [showRegister, setShowRegister] = useState(false);
  const [regForm, setRegForm] = useState({
    legal_name: '',
    trading_name: '',
    company_type: 'PVT_LTD',
    registration_number: '',
    country: 'Sri Lanka',
    tin_number: '',
    vat_number: '',
    email: '',
    phone: '',
    address: '',
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [profileTab, setProfileTab] = useState<ProfileTab>('overview');

  const [dirForm, setDirForm] = useState({
    full_name: '',
    nic_or_passport: '',
    designation: 'Director',
    appointment_date: '2026-01-01',
    is_authorized_signatory: true,
    signing_limit_lkr: '',
  });

  const [shForm, setShForm] = useState({
    shareholder_name: '',
    shareholder_type: 'INDIVIDUAL',
    nic_or_reg_no: '',
    shares_held: '1000',
    ownership_percentage: '',
    effective_from: '2026-01-01',
  });

  const [docForm, setDocForm] = useState({
    category: 'INCORPORATION',
    title: '',
    file_name: '',
    mime_type: 'application/pdf',
    file_size_bytes: '120000',
    storage_ref: '',
    expiry_date: '',
  });

  const [brandForm, setBrandForm] = useState({
    logo_url: '',
    primary_color: '#064e3b',
    accent_color: '#d97706',
    letterhead_header: '',
    invoice_footer: '',
    email_signature: '',
  });

  const [finForm, setFinForm] = useState({
    base_currency: 'LKR',
    fiscal_year_start_month: '4',
    fiscal_year_end_month: '3',
    tax_regime_reference: '',
    billing_legal_name: '',
    reporting_entity_code: '',
  });

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, listRes] = await Promise.all([
        M01CompanyAPI.getDashboard().catch(() => ({ data: null })),
        M01CompanyAPI.listDirectory({
          search: search || undefined,
          status: statusFilter || undefined,
        }).catch(() => ({ data: { data: [] } })),
      ]);
      setDashboard(dRes.data);
      const rows = Array.isArray(listRes.data?.data) ? listRes.data.data : [];
      setDirectory(rows);
      if (!selectedId && rows.length > 0) {
        setSelectedId(rows[0].id);
      }
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load companies', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, selectedId, addToast]);

  const loadProfile = useCallback(
    async (companyId: string) => {
      try {
        const res = await M01CompanyAPI.getProfile(companyId);
        const p = res.data;
        setProfile(p);
        if (p?.branding) {
          setBrandForm({
            logo_url: p.branding.logo_url || '',
            primary_color: p.branding.primary_color || '#064e3b',
            accent_color: p.branding.accent_color || '#d97706',
            letterhead_header: p.branding.letterhead_header || '',
            invoice_footer: p.branding.invoice_footer || '',
            email_signature: p.branding.email_signature || '',
          });
        }
        if (p?.financial_identity) {
          setFinForm({
            base_currency: p.financial_identity.base_currency || 'LKR',
            fiscal_year_start_month: String(p.financial_identity.fiscal_year_start_month || 4),
            fiscal_year_end_month: String(p.financial_identity.fiscal_year_end_month || 3),
            tax_regime_reference: p.financial_identity.tax_regime_reference || '',
            billing_legal_name: p.financial_identity.billing_legal_name || '',
            reporting_entity_code: p.financial_identity.reporting_entity_code || '',
          });
        }
      } catch (err: any) {
        addToast(err.response?.data?.message || 'Failed to load company profile', 'error');
      }
    },
    [addToast],
  );

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    if (selectedId) {
      void loadProfile(selectedId);
    }
  }, [selectedId, loadProfile]);

  const runLifecycle = async (action: 'submit' | 'approve' | 'reject' | 'suspend' | 'reactivate' | 'close') => {
    if (!selectedId) return;
    const reason = window.prompt(`Mandatory audit reason for ${action.toUpperCase()}:`);
    if (!reason?.trim()) return;
    try {
      await M01CompanyAPI[action](selectedId, reason.trim());
      addToast(`Company ${action} completed`, 'success');
      await loadDirectory();
      await loadProfile(selectedId);
    } catch (err: any) {
      addToast(err.response?.data?.message || `Failed to ${action} company`, 'error');
    }
  };

  return (
    <MainLayout title="M01 – Company Management">
      <div className="space-y-6">
        {/* Top KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Legal Companies', dashboard?.total_companies ?? directory.length, 'border-l-emerald-700'],
            ['Active Entities', dashboard?.by_status?.ACTIVE ?? 0, 'border-l-emerald-500'],
            ['Pending Approvals', dashboard?.pending_approvals_count ?? 0, 'border-l-amber-500'],
            ['Expiring Documents', dashboard?.expiring_documents_count ?? 0, 'border-l-red-500'],
          ].map(([label, value, border]) => (
            <div
              key={String(label)}
              className={`bg-white rounded-xl border border-stone-200 p-4 shadow-xs border-l-4 ${border}`}
            >
              <div className="text-xs font-bold uppercase tracking-wider text-stone-500">{label}</div>
              <div className="mt-1.5 text-2xl font-extrabold text-stone-900 tabular-nums">{value}</div>
            </div>
          ))}
        </div>

        {/* Search, Filter & Register Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="flex flex-wrap gap-2 flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search legal name, CMP code, or registration #..."
              className="px-3 py-2 border border-stone-300 rounded-lg text-sm flex-1 min-w-[220px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-stone-300 rounded-lg text-sm"
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => setShowRegister((v) => !v)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold"
          >
            {showRegister ? 'Close Registration' : '+ Register Legal Company'}
          </button>
        </div>

        {/* Registration Form */}
        {showRegister && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const res = await M01CompanyAPI.register(regForm);
                addToast(`Registered ${res.data?.company_code} in DRAFT status`, 'success');
                setShowRegister(false);
                setRegForm({
                  legal_name: '',
                  trading_name: '',
                  company_type: 'PVT_LTD',
                  registration_number: '',
                  country: 'Sri Lanka',
                  tin_number: '',
                  vat_number: '',
                  email: '',
                  phone: '',
                  address: '',
                });
                await loadDirectory();
                if (res.data?.id) setSelectedId(res.data.id);
              } catch (err: any) {
                addToast(err.response?.data?.message || 'Company registration failed', 'error');
              }
            }}
            className="bg-white rounded-xl border border-emerald-200 p-5 shadow-xs space-y-3"
          >
            <h3 className="font-bold text-stone-900">New Legal Company Registration</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                value={regForm.legal_name}
                onChange={(e) => setRegForm((p) => ({ ...p, legal_name: e.target.value }))}
                placeholder="Legal Name *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={regForm.trading_name}
                onChange={(e) => setRegForm((p) => ({ ...p, trading_name: e.target.value }))}
                placeholder="Trading Name"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <select
                value={regForm.company_type}
                onChange={(e) => setRegForm((p) => ({ ...p, company_type: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="PVT_LTD">Private Limited (Pvt Ltd)</option>
                <option value="PUBLIC_LTD">Public Limited (PLC)</option>
                <option value="PARTNERSHIP">Partnership</option>
                <option value="SOLE_PROPRIETORSHIP">Sole Proprietorship</option>
                <option value="COOPERATIVE">Cooperative Society</option>
              </select>
              <input
                required
                value={regForm.registration_number}
                onChange={(e) => setRegForm((p) => ({ ...p, registration_number: e.target.value }))}
                placeholder="Registration Number (e.g. PV00123456) *"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={regForm.tin_number}
                onChange={(e) => setRegForm((p) => ({ ...p, tin_number: e.target.value }))}
                placeholder="TIN Number"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={regForm.vat_number}
                onChange={(e) => setRegForm((p) => ({ ...p, vat_number: e.target.value }))}
                placeholder="VAT Number"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                type="email"
                value={regForm.email}
                onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="Official Email"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <input
                value={regForm.phone}
                onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="Phone"
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-sm font-semibold"
              >
                Create Draft Company
              </button>
            </div>
          </form>
        )}

        {/* Directory + Profile Split */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left Directory List */}
          <div className="xl:col-span-4 bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
            <h3 className="font-bold text-sm text-stone-900 mb-3">
              Company Directory ({directory.length})
            </h3>
            {loading ? (
              <p className="text-xs text-stone-500 py-6 text-center">Loading directory...</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {directory.map((c) => {
                  const active = c.id === selectedId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      className={`w-full text-left p-3 rounded-lg transition ${
                        active ? 'bg-emerald-50 border border-emerald-200' : 'hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-emerald-800">
                          {c.company_code || 'CMP'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700 uppercase">
                          {c.status}
                        </span>
                      </div>
                      <div className="font-semibold text-sm text-stone-900 mt-1">
                        {c.legal_name || c.name}
                      </div>
                      <div className="text-xs text-stone-500">
                        Reg: {c.registration_number || '—'} · {c.country || 'Sri Lanka'}
                      </div>
                    </button>
                  );
                })}
                {directory.length === 0 && (
                  <p className="text-xs text-stone-500 py-6 text-center">
                    No companies match your filter.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right Enterprise Profile Workspace */}
          <div className="xl:col-span-8 bg-white rounded-xl border border-stone-200 p-5 shadow-xs">
            {!profile ? (
              <p className="text-sm text-stone-500 py-10 text-center">
                Select a legal company from the directory to manage its profile, directors,
                ownership, documents, branding, and lifecycle.
              </p>
            ) : (
              <div className="space-y-5">
                {/* Header & Lifecycle Controls */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-stone-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded">
                        {profile.company.company_code}
                      </span>
                      <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {profile.company.status}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-stone-900 mt-1">
                      {profile.company.legal_name || profile.company.name}
                    </h3>
                    <p className="text-xs text-stone-500">
                      {profile.company.company_type} · Reg #{profile.company.registration_number || '—'} ·{' '}
                      {profile.mills_count} Mill(s) linked via M02
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {profile.company.status.toUpperCase() === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => runLifecycle('submit')}
                        className="px-3 py-1.5 text-xs font-semibold bg-amber-600 text-white rounded-lg"
                      >
                        Submit for Approval
                      </button>
                    )}
                    {profile.company.status.toUpperCase() === 'PENDING_APPROVAL' && (
                      <>
                        <button
                          type="button"
                          onClick={() => runLifecycle('approve')}
                          className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg"
                        >
                          Approve (SoD)
                        </button>
                        <button
                          type="button"
                          onClick={() => runLifecycle('reject')}
                          className="px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {profile.company.status.toUpperCase() === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => runLifecycle('suspend')}
                        className="px-3 py-1.5 text-xs font-semibold bg-amber-700 text-white rounded-lg"
                      >
                        Suspend
                      </button>
                    )}
                    {profile.company.status.toUpperCase() === 'SUSPENDED' && (
                      <button
                        type="button"
                        onClick={() => runLifecycle('reactivate')}
                        className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg"
                      >
                        Reactivate
                      </button>
                    )}
                    {profile.company.status.toUpperCase() !== 'CLOSED' && (
                      <button
                        type="button"
                        onClick={() => runLifecycle('close')}
                        className="px-3 py-1.5 text-xs font-semibold bg-stone-700 text-white rounded-lg"
                      >
                        Close Entity
                      </button>
                    )}
                  </div>
                </div>

                {/* Profile Tabs */}
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['overview', 'Overview'],
                      ['legal', 'Legal & Contacts'],
                      ['governance', `Directors (${profile.directors.length}) & Ownership (${profile.total_active_ownership_percent}%)`],
                      ['documents', `Documents (${profile.documents.length})`],
                      ['branding', 'Branding'],
                      ['financial', 'Financial Identity'],
                      ['audit', `Status History (${profile.status_history.length})`],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setProfileTab(k)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        profileTab === k
                          ? 'bg-emerald-800 text-amber-50'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Tab Content */}
                {profileTab === 'overview' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="rounded-xl bg-[#f7f6f0] p-4 space-y-1.5">
                      <div className="text-xs font-bold uppercase text-stone-500">Identity</div>
                      <div><strong>Legal Name:</strong> {profile.company.legal_name || profile.company.name}</div>
                      <div><strong>Trading Name:</strong> {profile.company.trading_name || '—'}</div>
                      <div><strong>TIN / VAT / SVAT:</strong> {profile.company.tin_number || '—'} / {profile.company.vat_number || '—'} / {profile.company.svat_number || '—'}</div>
                      <div><strong>Industry:</strong> {profile.company.industry}</div>
                    </div>
                    <div className="rounded-xl bg-[#f7f6f0] p-4 space-y-1.5">
                      <div className="text-xs font-bold uppercase text-stone-500">Contact & Reach</div>
                      <div><strong>Email:</strong> {profile.company.email || '—'}</div>
                      <div><strong>Phone:</strong> {profile.company.phone || '—'}</div>
                      <div><strong>Website:</strong> {profile.company.website || '—'}</div>
                      <div><strong>Registered Address:</strong> {profile.company.address || '—'}</div>
                    </div>
                  </div>
                )}

                {profileTab === 'legal' && (
                  <div className="space-y-4 text-sm">
                    <div className="rounded-xl bg-[#f7f6f0] p-4">
                      <div className="text-xs font-bold uppercase text-stone-500 mb-2">
                        Registered Addresses ({profile.addresses.length}) & Contacts ({profile.contacts.length})
                      </div>
                      <p className="text-xs text-stone-600">
                        Legal Jurisdiction: <strong>{profile.legal_details?.jurisdiction || profile.company.country}</strong> ·
                        Registrar: <strong>{profile.legal_details?.registrar_name || 'Registrar of Companies (Sri Lanka)'}</strong>
                      </p>
                    </div>
                  </div>
                )}

                {profileTab === 'governance' && (
                  <div className="space-y-5">
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                      Directors and shareholders recorded here are legal governance records only — adding a director <strong>never</strong> automatically creates an ERP user account or permissions.
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await M01CompanyAPI.addDirector(selectedId!, {
                            ...dirForm,
                            signing_limit_lkr: dirForm.signing_limit_lkr
                              ? Number(dirForm.signing_limit_lkr)
                              : undefined,
                          });
                          addToast('Director appointed', 'success');
                          setDirForm((p) => ({ ...p, full_name: '', nic_or_passport: '' }));
                          await loadProfile(selectedId!);
                        } catch (err: any) {
                          addToast(err.response?.data?.message || 'Failed to add director', 'error');
                        }
                      }}
                      className="grid grid-cols-1 md:grid-cols-4 gap-2"
                    >
                      <input
                        required
                        value={dirForm.full_name}
                        onChange={(e) => setDirForm((p) => ({ ...p, full_name: e.target.value }))}
                        placeholder="Director Full Name *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        required
                        value={dirForm.nic_or_passport}
                        onChange={(e) => setDirForm((p) => ({ ...p, nic_or_passport: e.target.value }))}
                        placeholder="NIC / Passport *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        type="number"
                        value={dirForm.signing_limit_lkr}
                        onChange={(e) => setDirForm((p) => ({ ...p, signing_limit_lkr: e.target.value }))}
                        placeholder="Signing Limit LKR"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
                      >
                        + Add Director
                      </button>
                    </form>

                    <ul className="divide-y text-sm">
                      {profile.directors.map((d: any) => (
                        <li key={d.id} className="py-2 flex justify-between">
                          <span>
                            <strong>{d.full_name}</strong> ({d.designation}) · NIC: {d.nic_or_passport}
                          </span>
                          <span className="text-xs font-semibold text-emerald-800">
                            {d.is_authorized_signatory ? 'Authorized Signatory' : 'Non-Signatory'} · {d.status}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await M01CompanyAPI.addShareholder(selectedId!, {
                            ...shForm,
                            shares_held: Number(shForm.shares_held),
                            ownership_percentage: Number(shForm.ownership_percentage),
                          });
                          addToast('Shareholder added', 'success');
                          setShForm((p) => ({ ...p, shareholder_name: '', nic_or_reg_no: '', ownership_percentage: '' }));
                          await loadProfile(selectedId!);
                        } catch (err: any) {
                          addToast(err.response?.data?.message || 'Failed to add shareholder', 'error');
                        }
                      }}
                      className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-3 border-t"
                    >
                      <input
                        required
                        value={shForm.shareholder_name}
                        onChange={(e) => setShForm((p) => ({ ...p, shareholder_name: e.target.value }))}
                        placeholder="Shareholder Name *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        required
                        value={shForm.nic_or_reg_no}
                        onChange={(e) => setShForm((p) => ({ ...p, nic_or_reg_no: e.target.value }))}
                        placeholder="NIC / Reg No *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        type="number"
                        step="0.001"
                        required
                        value={shForm.ownership_percentage}
                        onChange={(e) => setShForm((p) => ({ ...p, ownership_percentage: e.target.value }))}
                        placeholder="Ownership % (<=100) *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 bg-amber-600 text-white rounded-lg text-sm font-semibold"
                      >
                        + Add Shareholder
                      </button>
                    </form>

                    <ul className="divide-y text-sm">
                      {profile.shareholders.map((s: any) => (
                        <li key={s.id} className="py-2 flex justify-between">
                          <span>
                            <strong>{s.shareholder_name}</strong> ({s.shareholder_type}) · {s.shares_held} shares
                          </span>
                          <span className="font-bold text-stone-900">{s.ownership_percentage}%</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {profileTab === 'documents' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await M01CompanyAPI.uploadDocument(selectedId!, {
                            ...docForm,
                            file_size_bytes: Number(docForm.file_size_bytes),
                            expiry_date: docForm.expiry_date || undefined,
                          });
                          addToast('Versioned legal document uploaded', 'success');
                          setDocForm((p) => ({ ...p, title: '', file_name: '', storage_ref: '' }));
                          await loadProfile(selectedId!);
                        } catch (err: any) {
                          addToast(err.response?.data?.message || 'Document upload failed', 'error');
                        }
                      }}
                      className="grid grid-cols-1 md:grid-cols-3 gap-2"
                    >
                      <select
                        value={docForm.category}
                        onChange={(e) => setDocForm((p) => ({ ...p, category: e.target.value }))}
                        className="px-3 py-2 border rounded-lg text-sm"
                      >
                        <option value="INCORPORATION">Incorporation</option>
                        <option value="TAX">Tax Certificate</option>
                        <option value="LICENSE">Business License</option>
                        <option value="MILL_PERMIT">Mill Permit</option>
                        <option value="BOARD_RESOLUTION">Board Resolution</option>
                      </select>
                      <input
                        required
                        value={docForm.title}
                        onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Document Title *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        required
                        value={docForm.file_name}
                        onChange={(e) => setDocForm((p) => ({ ...p, file_name: e.target.value }))}
                        placeholder="File Name (e.g. cert.pdf) *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        required
                        value={docForm.storage_ref}
                        onChange={(e) => setDocForm((p) => ({ ...p, storage_ref: e.target.value }))}
                        placeholder="Secure Storage Ref *"
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <input
                        type="date"
                        value={docForm.expiry_date}
                        onChange={(e) => setDocForm((p) => ({ ...p, expiry_date: e.target.value }))}
                        className="px-3 py-2 border rounded-lg text-sm"
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
                      >
                        + Upload Document v1
                      </button>
                    </form>

                    <ul className="divide-y text-sm">
                      {profile.documents.map((doc: any) => (
                        <li key={doc.id} className="py-2 flex items-center justify-between">
                          <span>
                            <strong className="font-mono text-xs text-emerald-800 mr-2">
                              {doc.document_code}
                            </strong>
                            {doc.title} (v{doc.current_version} · {doc.category})
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="text-xs font-semibold">{doc.verification_status}</span>
                            {doc.verification_status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await M01CompanyAPI.verifyDocument(selectedId!, doc.id);
                                    addToast('Document verified', 'success');
                                    await loadProfile(selectedId!);
                                  } catch (err: any) {
                                    addToast(err.response?.data?.message || 'Verification blocked (SoD)', 'error');
                                  }
                                }}
                                className="px-2 py-1 text-xs bg-emerald-700 text-white rounded"
                              >
                                Verify
                              </button>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {profileTab === 'branding' && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await M01CompanyAPI.upsertBranding(selectedId!, brandForm);
                        addToast('Company branding & document templates saved', 'success');
                        await loadProfile(selectedId!);
                      } catch (err: any) {
                        addToast(err.response?.data?.message || 'Failed to save branding', 'error');
                      }
                    }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    <input
                      value={brandForm.logo_url}
                      onChange={(e) => setBrandForm((p) => ({ ...p, logo_url: e.target.value }))}
                      placeholder="Company Logo URL"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <input
                      value={brandForm.letterhead_header}
                      onChange={(e) => setBrandForm((p) => ({ ...p, letterhead_header: e.target.value }))}
                      placeholder="Letterhead Header Text"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <input
                      value={brandForm.invoice_footer}
                      onChange={(e) => setBrandForm((p) => ({ ...p, invoice_footer: e.target.value }))}
                      placeholder="Invoice / Quotation Footer"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <input
                      value={brandForm.email_signature}
                      onChange={(e) => setBrandForm((p) => ({ ...p, email_signature: e.target.value }))}
                      placeholder="Official Email Signature"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <button
                      type="submit"
                      className="md:col-span-2 px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
                    >
                      Save Branding & Templates
                    </button>
                  </form>
                )}

                {profileTab === 'financial' && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await M01CompanyAPI.upsertFinancialIdentity(selectedId!, {
                          ...finForm,
                          fiscal_year_start_month: Number(finForm.fiscal_year_start_month),
                          fiscal_year_end_month: Number(finForm.fiscal_year_end_month),
                        });
                        addToast('Company financial identity saved (accounting managed in M36)', 'success');
                        await loadProfile(selectedId!);
                      } catch (err: any) {
                        addToast(err.response?.data?.message || 'Failed to save financial identity', 'error');
                      }
                    }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    <input
                      value={finForm.base_currency}
                      onChange={(e) => setFinForm((p) => ({ ...p, base_currency: e.target.value }))}
                      placeholder="Base Currency (LKR)"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <input
                      value={finForm.tax_regime_reference}
                      onChange={(e) => setFinForm((p) => ({ ...p, tax_regime_reference: e.target.value }))}
                      placeholder="Tax Regime Reference (no hardcoded rates)"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <input
                      value={finForm.billing_legal_name}
                      onChange={(e) => setFinForm((p) => ({ ...p, billing_legal_name: e.target.value }))}
                      placeholder="Billing Legal Name"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <input
                      value={finForm.reporting_entity_code}
                      onChange={(e) => setFinForm((p) => ({ ...p, reporting_entity_code: e.target.value }))}
                      placeholder="Reporting Entity Code (M36 link)"
                      className="px-3 py-2 border rounded-lg text-sm"
                    />
                    <button
                      type="submit"
                      className="md:col-span-2 px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold"
                    >
                      Save Financial Identity
                    </button>
                  </form>
                )}

                {profileTab === 'audit' && (
                  <ul className="divide-y text-sm">
                    {profile.status_history.map((h: any) => (
                      <li key={h.id} className="py-2 flex justify-between">
                        <span>
                          <strong>{h.previous_status || 'NEW'} → {h.new_status}</strong> · {h.reason}
                        </span>
                        <span className="text-xs text-stone-500">
                          {new Date(h.changed_at).toLocaleString()}
                        </span>
                      </li>
                    ))}
                    {profile.status_history.length === 0 && (
                      <li className="py-4 text-stone-500 text-xs">
                        No lifecycle transitions recorded yet.
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map((t) => (
          <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </MainLayout>
  );
}
