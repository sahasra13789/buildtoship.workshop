import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bug,
  CalendarRange,
  CloudRain,
  Droplets,
  FlaskConical,
  MessageSquareText,
  ShieldCheck,
  Sprout,
  Wheat,
} from 'lucide-react';

const CAPABILITIES = [
  {
    icon: FlaskConical,
    title: 'Soil Health Monitoring',
    desc: 'Track pH, EC, moisture, organic matter, and NPK with AI deficiency diagnostics.',
  },
  {
    icon: Wheat,
    title: 'Crop Recommendation',
    desc: 'Rank optimal crops tailored to soil texture, climate, season, and water supply.',
  },
  {
    icon: Bug,
    title: 'Pest & Disease Detection',
    desc: 'Upload leaf or plant photos for multimodal Gemini vision analysis and IPM steps.',
  },
  {
    icon: Sprout,
    title: 'Fertilizer Planning',
    desc: 'Calculate balanced NPK requirements and split schedules with safety intervals.',
  },
  {
    icon: Droplets,
    title: 'Smart Irrigation',
    desc: 'Get mm-level irrigation guidance and rain deferral rules from forecast context.',
  },
  {
    icon: CloudRain,
    title: 'Weather Alerts',
    desc: 'Turn heat, frost, wind, and humidity forecasts into concrete field actions.',
  },
  {
    icon: CalendarRange,
    title: 'Seasonal Farming Plans',
    desc: 'Generate sowing-to-harvest timelines with checkable tasks and scouting milestones.',
  },
  {
    icon: MessageSquareText,
    title: 'AI Agronomist Chat',
    desc: 'Ask context-aware follow-up questions grounded in your farm plots and history.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white">
              <Sprout className="h-5 w-5" />
            </div>
            <span className="text-base font-bold text-slate-900">AgriPulse AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-slate-700 hover:text-brand-700">
              Sign in
            </Link>
            <Link to="/signup" className="btn-primary">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-emerald-700 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-emerald-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              Smart Precision Agriculture System
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Replace farming guesswork with data-backed precision agronomy.
            </h1>
            <p className="mt-4 text-base text-emerald-100 sm:text-lg">
              Built for small-scale farmers, commercial operations, agricultural students, and consultants. Combine soil data, weather forecasts, and plant imagery into structured, actionable advisories powered by Google Gemini.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-brand-900 shadow hover:bg-emerald-50"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Sign In to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Eight precision-agriculture workflows in one platform
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Every recommendation is schema-validated, tenant-isolated with Row Level Security, and archived per farm plot.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card transition hover:border-brand-300">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6">
          <span>AgriPulse AI — Smart Precision Agriculture System</span>
          <span>Always confirm agrochemical dosages with local agricultural extension services.</span>
        </div>
      </footer>
    </div>
  );
}

