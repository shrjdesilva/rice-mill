import { useState } from 'react';
import { useAuthStore } from '../hooks/useAuthStore';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, error, isLoading, clearError } = useAuthStore();
  const [formData, setFormData] = useState({ email: '', password: '' });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    try {
      await login(formData.email, formData.password);
      navigate('/dashboard');
    } catch {
      // Error is already in store
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f7f6f0]">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#02261d] via-[#04392c] to-[#065f46] text-emerald-50 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 -bottom-24 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-2xl text-[#03261d] font-bold shadow-lg">
            🌾
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white">Ceylon Grain</div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
              Rice Mill ERP
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-5">
          <span className="inline-block rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 text-xs font-semibold text-amber-200">
            Enterprise Milling & Distribution Platform
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-white leading-tight">
            From Paddy Field to Retail Shelf — Fully Reconciled.
          </h1>
          <p className="text-emerald-100/80 text-sm leading-relaxed">
            Built for Sri Lankan multi-mill operations with strict Company vs. Customer paddy
            segregation, segregation-of-duties approvals, and balanced double-entry accounting.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-3">
            {[
              ['Multi-Mill Scope', 'Isolated inventory & P&L per mill'],
              ['Dual Ownership', 'Company & custom milling separated'],
              ['Credit & Rotation', 'Automated limits & quarantine QC'],
              ['Double-Entry GL', 'Balanced journals & real-time BI'],
            ].map(([title, desc]) => (
              <div
                key={title}
                className="rounded-xl bg-white/5 border border-emerald-700/50 p-3.5 backdrop-blur-xs"
              >
                <div className="text-xs font-bold text-amber-300">{title}</div>
                <div className="text-xs text-emerald-100/75 mt-0.5">{desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-emerald-200/60">
          © 2026 Ceylon Grain Rice Mill ERP · Role-Based Access & Full Audit Trail
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-stone-900/5 border border-stone-200/80 p-8 sm:p-10">
          <div className="flex items-center gap-3 mb-7 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-xl">
              🌾
            </div>
            <div>
              <div className="font-bold text-stone-900">Ceylon Grain</div>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-amber-700">
                Rice Mill ERP
              </div>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-stone-900 tracking-tight">Welcome back</h2>
          <p className="text-sm text-stone-500 mt-1 mb-6">
            Sign in with your authorized enterprise credentials.
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                placeholder="name@ricemill.lk"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600 mb-1.5">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 outline-none transition"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-gradient-to-r from-[#064e3b] to-[#047857] hover:from-[#04392c] hover:to-[#065f46] text-white font-semibold py-2.5 px-4 rounded-xl shadow-md shadow-emerald-900/15 transition disabled:opacity-50"
            >
              {isLoading ? 'Signing in...' : 'Sign In to Workspace'}
            </button>
          </form>

          <p className="text-center text-xs text-stone-400 mt-6">
            Accounts, roles, and mill grants are managed by your System Administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
