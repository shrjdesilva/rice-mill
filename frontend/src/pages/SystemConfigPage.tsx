import { useCallback, useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { SystemConfigAPI } from '../services/endpoints';
import { Toast, useToast } from '../components/Toast';
import { useAuthStore } from '../hooks/useAuthStore';
import { EnterpriseConfigCenter } from '../components/EnterpriseConfigCenter';

interface SystemConfigRow {
  id: string;
  category: string;
  scope_key: string;
  config_key: string;
  config_value: unknown;
  description?: string | null;
  updated_at: string;
}

const CATEGORIES = [
  'general',
  'company',
  'mill',
  'financial_year',
  'currency',
  'uom',
  'numbering',
  'tax',
  'business_rules',
  'notifications',
];

export default function SystemConfigPage() {
  const { toasts, addToast, removeToast } = useToast();
  const user = useAuthStore((s) => s.user);
  const [configs, setConfigs] = useState<SystemConfigRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    category: 'business_rules',
    config_key: '',
    config_value_raw: '',
    description: '',
  });

  const loadConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await SystemConfigAPI.listConfigs();
      setConfigs(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to load system configurations', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    void loadConfigs();
  }, [loadConfigs]);

  const handleSeedDefaults = async () => {
    try {
      const res = await SystemConfigAPI.seedDefaults();
      addToast(
        `Initialized defaults (${res.data?.created ?? 0} added, ${res.data?.total ?? 0} total)`,
        'success',
      );
      await loadConfigs();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to seed defaults', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.config_key.trim()) return;
    let parsedValue: any = form.config_value_raw.trim();
    try {
      parsedValue = JSON.parse(parsedValue);
    } catch {
      // Keep as plain string when not valid JSON
    }

    try {
      await SystemConfigAPI.upsertConfig({
        category: form.category,
        config_key: form.config_key.trim(),
        config_value: parsedValue,
        description: form.description.trim() || undefined,
      });
      addToast('Configuration saved and audited', 'success');
      setForm((prev) => ({ ...prev, config_key: '', config_value_raw: '', description: '' }));
      await loadConfigs();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to save configuration', 'error');
    }
  };

  return (
    <MainLayout title="System Configuration">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">System Configuration (M09)</h2>
            <p className="text-sm text-gray-600 mt-1">
              Configurable business rules, numbering prefixes, financial year, currency, and tax parameters
            </p>
          </div>
          <button
            onClick={() => void handleSeedDefaults()}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700"
          >
            Initialize Sri Lankan ERP Defaults
          </button>
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-lg shadow p-5 space-y-4">
          <h3 className="font-semibold text-gray-900">Add or Update Setting</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={form.config_key}
              onChange={(e) => setForm((p) => ({ ...p, config_key: e.target.value }))}
              required
              placeholder="Config key (e.g. default_currency)"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={form.config_value_raw}
              onChange={(e) => setForm((p) => ({ ...p, config_value_raw: e.target.value }))}
              required
              placeholder='Value (JSON or string, e.g. 60 or "LKR")'
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Description (optional)"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
            >
              Save Setting
            </button>
          </div>
        </form>

        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Category</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Key</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Value</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Description</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                    Loading configurations...
                  </td>
                </tr>
              ) : configs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                    No configurations yet. Click "Initialize Sri Lankan ERP Defaults" to seed starter rules.
                  </td>
                </tr>
              ) : (
                configs.map((cfg) => (
                  <tr key={cfg.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded text-xs font-medium bg-slate-100 text-slate-700">
                        {cfg.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-900">{cfg.config_key}</td>
                    <td className="px-4 py-3 font-mono text-xs text-indigo-700 max-w-xs truncate">
                      {JSON.stringify(cfg.config_value)}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{cfg.description || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() =>
                          setForm({
                            category: cfg.category,
                            config_key: cfg.config_key,
                            config_value_raw: JSON.stringify(cfg.config_value),
                            description: cfg.description || '',
                          })
                        }
                        className="text-indigo-600 hover:underline text-xs font-medium"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* M09 Enterprise Configuration Engine */}
        <div className="pt-4 border-t border-gray-200">
          <div className="mb-4">
            <h3 className="text-lg font-bold text-gray-900">
              M09 – Enterprise Configuration, Versioning &amp; Numbering Engine
            </h3>
            <p className="text-xs text-gray-600">
              Typed configuration definitions, Company → Mill → Branch inheritance, SoD change
              approvals, concurrency-safe numbering, UOM conversions &amp; secret-free backups
            </p>
          </div>
          <EnterpriseConfigCenter
            currentUserId={user?.id}
            onNotify={(msg, type) => addToast(msg, type)}
          />
        </div>
      </div>

      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </MainLayout>
  );
}
