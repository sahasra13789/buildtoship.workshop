import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  CalendarRange,
  CloudRain,
  FlaskConical,
  Loader2,
  MapPin,
  MessageSquareText,
  Plus,
} from 'lucide-react';
import type { AdvisoryRecord, FarmPlot, SeasonalPlanRecord } from '@shared/schemas';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../lib/api';
import { SeverityBadge } from '../components/Common/SeverityBadge';
import { EmptyState } from '../components/Common/EmptyState';

export function DashboardPage() {
  const { profile } = useAuth();

  const plotsQuery = useQuery({
    queryKey: ['plots'],
    queryFn: () => apiRequest<FarmPlot[]>('/plots'),
  });

  const advisoriesQuery = useQuery({
    queryKey: ['advisories', 'recent'],
    queryFn: () => apiRequest<AdvisoryRecord[]>('/advisories?limit=8'),
  });

  const plansQuery = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiRequest<SeasonalPlanRecord[]>('/plans/seasonal'),
  });

  const plots = plotsQuery.data ?? [];
  const advisories = advisoriesQuery.data ?? [];
  const plans = plansQuery.data ?? [];
  const weatherAlerts = advisories.filter((a) => a.domain === 'weather_alert');
  const highRiskCount = advisories.filter(
    (a) => a.severity === 'high' || a.severity === 'critical'
  ).length;
  const totalHectares = plots.reduce((acc, p) => acc + Number(p.area_hectares), 0);

  const isLoading = plotsQuery.isLoading || advisoriesQuery.isLoading;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {profile?.full_name || 'Grower'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Precision agriculture overview across your plots, weather risks, and AI advisories.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/plots" className="btn-secondary">
            <Plus className="h-4 w-4" /> Manage Plots
          </Link>
          <Link to="/advisories/pest-scan" className="btn-primary">
            <Bug className="h-4 w-4" /> Scan Plant
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <p className="text-xs font-medium text-slate-500">Registered Plots</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{plots.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {totalHectares.toFixed(2)} ha managed
          </p>
        </div>
        <div className="card">
          <p className="text-xs font-medium text-slate-500">Recent Advisories</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{advisories.length}</p>
          <p className="mt-1 text-xs text-slate-500">Across all AI modules</p>
        </div>
        <div className="card">
          <p className="text-xs font-medium text-slate-500">High/Critical Alerts</p>
          <p className="mt-1 text-2xl font-bold text-orange-600">{highRiskCount}</p>
          <p className="mt-1 text-xs text-slate-500">
            {weatherAlerts.length} weather alert reports
          </p>
        </div>
        <div className="card">
          <p className="text-xs font-medium text-slate-500">Seasonal Plans</p>
          <p className="mt-1 text-2xl font-bold text-brand-700">{plans.length}</p>
          <p className="mt-1 text-xs text-slate-500">Active sowing-to-harvest guides</p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: '/advisories/soil-crop', icon: FlaskConical, label: 'Soil, Crop & NPK', sub: 'Analyze soil & nutrients' },
          { to: '/advisories/pest-scan', icon: Bug, label: 'Pest & Disease Scan', sub: 'Upload plant photo' },
          { to: '/advisories/irrigation-weather', icon: CloudRain, label: 'Irrigation & Weather', sub: 'Schedule & alerts' },
          { to: '/assistant', icon: MessageSquareText, label: 'AI Agronomist', sub: 'Ask contextual questions' },
        ].map(({ to, icon: Icon, label, sub }) => (
          <Link
            key={to}
            to={to}
            className="card flex items-center gap-3 transition hover:border-brand-400 hover:bg-brand-50/40"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{label}</p>
              <p className="truncate text-xs text-slate-500">{sub}</p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
          </Link>
        ))}
      </div>

      {plots.length === 0 && !plotsQuery.isLoading ? (
        <EmptyState
          icon={MapPin}
          title="Start by creating your first farm plot"
          description="Adding soil texture, area, and irrigation details unlocks personalized crop, NPK, irrigation, and weather advisories."
          action={
            <Link to="/plots" className="btn-primary">
              <Plus className="h-4 w-4" /> Add Farm Plot
            </Link>
          }
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent AI Advisories</h2>
            <Link to="/advisories/soil-crop" className="text-xs font-semibold text-brand-700 hover:text-brand-800">
              New Advisory
            </Link>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading advisories...
            </div>
          ) : advisories.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">
              No advisories generated yet. Run a soil analysis, pest scan, or irrigation schedule to populate your history.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {advisories.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs capitalize text-slate-500">
                      {item.domain.replace('_', ' ')} · {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                  <SeverityBadge severity={item.severity} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Weather & Plan Highlights
          </h2>

          {weatherAlerts.length > 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-semibold">Latest Weather Advisory</p>
              <p className="mt-1">{weatherAlerts[0].title}</p>
              <Link
                to="/advisories/irrigation-weather"
                className="mt-2 inline-block font-semibold underline"
              >
                Review weather actions
              </Link>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              No active weather alerts yet. Run a weather check for your plots.
            </p>
          )}

          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <CalendarRange className="h-3.5 w-3.5 text-brand-700" /> Recent Plans
              </span>
              <Link to="/plans" className="text-xs font-semibold text-brand-700">
                View all
              </Link>
            </div>
            {plans.length === 0 ? (
              <p className="text-xs text-slate-500">No seasonal plans created yet.</p>
            ) : (
              <ul className="space-y-2">
                {plans.slice(0, 3).map((plan) => (
                  <li key={plan.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <p className="font-semibold text-slate-800">{plan.crop_name}</p>
                    <p className="capitalize text-slate-500">
                      {plan.season} · Sown {plan.sowing_date}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

