import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../hooks/useAuthStore';
import Sidebar from './Sidebar';

interface MainLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function MainLayout({ children, title }: MainLayoutProps) {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f7f6f0] text-emerald-900 font-medium">
        Loading workspace...
      </div>
    );
  }

  const displayName = user.first_name || user.email.split('@')[0];

  return (
    <div className="flex min-h-screen bg-[#f7f6f0] text-stone-900">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Executive Header */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-stone-200/80">
          <div className="mx-auto flex max-w-full items-center justify-between px-4 py-3.5 sm:px-7">
            <div className="pl-9 md:pl-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                  {title || 'Executive Command Center'}
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>
              <p className="text-stone-500 text-xs sm:text-sm mt-0.5">
                Sri Lankan Rice Milling & Distribution Enterprise Suite
              </p>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-stone-800 leading-tight">{displayName}</p>
                <p className="text-xs text-stone-500">{user.email}</p>
              </div>
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#064e3b] to-amber-600 ring-2 ring-amber-200 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                {displayName.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-7">
            {children}
          </div>
        </main>

        {/* Refined Footer */}
        <footer className="bg-white/70 border-t border-stone-200/80 px-6 py-3 text-center text-xs text-stone-500">
          <p>Ceylon Grain · Rice Mill Enterprise Resource Planning · Double-Entry & Multi-Mill Edition</p>
        </footer>
      </div>
    </div>
  );
}
