import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bug,
  CalendarRange,
  CloudRain,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareText,
  Settings,
  Sprout,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/plots', label: 'Farm Plots', icon: MapPin },
  { to: '/advisories/soil-crop', label: 'Soil, Crop & NPK', icon: FlaskConical },
  { to: '/advisories/pest-scan', label: 'Pest & Disease Scan', icon: Bug },
  { to: '/advisories/irrigation-weather', label: 'Irrigation & Weather', icon: CloudRain },
  { to: '/plans', label: 'Seasonal Plans', icon: CalendarRange },
  { to: '/assistant', label: 'AI Agronomist', icon: MessageSquareText },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const PERSONA_LABELS: Record<string, string> = {
  smallholder: 'Small-scale Farmer',
  commercial: 'Commercial Farmer',
  student: 'Agri Student',
  consultant: 'Consultant / Org',
};

export function AppShell() {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const renderLinks = (onClick?: () => void) => (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onClick}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-brand-50 text-brand-800'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const renderFooter = () => (
    <div className="border-t border-slate-200 p-4">
      <div className="mb-3 rounded-lg bg-slate-50 px-3 py-2.5">
        <p className="truncate text-sm font-semibold text-slate-900">
          {profile?.full_name || user?.email || 'Farmer'}
        </p>
        <p className="mt-0.5 inline-block rounded bg-brand-100 px-1.5 py-0.5 text-[11px] font-medium text-brand-800">
          {PERSONA_LABELS[profile?.persona ?? 'smallholder'] ?? 'Farmer'}
        </p>
      </div>
      <button
        type="button"
        onClick={handleSignOut}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:border-red-200 hover:text-red-700"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900">AgriPulse AI</p>
            <p className="text-[11px] text-slate-500">Precision Agriculture</p>
          </div>
        </div>
        {renderLinks()}
        {renderFooter()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white">
                  <Sprout className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-slate-900">AgriPulse AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setMobileOpen(false))}
            {renderFooter()}
          </aside>
        </div>
      ) : null}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Sprout className="h-5 w-5 text-brand-700" />
            <span className="text-sm font-bold text-slate-900">AgriPulse AI</span>
          </div>
          <div className="w-9" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
