import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudRain, Droplets, Loader2, Sparkles } from 'lucide-react';
import type {
  AdvisoryRecord,
  FarmPlot,
  IrrigationOutput,
  WeatherAlertOutput,
} from '@shared/schemas';
import { apiRequest } from '../lib/api';
import { AdvisoryResultCard } from '../components/Advisories/AdvisoryResultCard';
import { EmptyState } from '../components/Common/EmptyState';
import { SeverityBadge } from '../components/Common/SeverityBadge';
import { useToast } from '../components/Common/Toast';

export function IrrigationWeatherPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [plotId, setPlotId] = useState('');
  const [submittingIrr, setSubmittingIrr] = useState(false);
  const [submittingWeather, setSubmittingWeather] = useState(false);

  // Irrigation inputs
  const [cropName, setCropName] = useState('');
  const [growthStage, setGrowthStage] = useState('vegetative');
  const [moisturePct, setMoisturePct] = useState('');
  const [daysSince, setDaysSince] = useState('');
  const [rainForecast7d, setRainForecast7d] = useState('');

  // Weather inputs
  const [activeCrops, setActiveCrops] = useState('');
  const [tempC, setTempC] = useState('');
  const [humidityPct, setHumidityPct] = useState('');
  const [windKph, setWindKph] = useState('');

  const [irrResult, setIrrResult] = useState<{ record: AdvisoryRecord; output: IrrigationOutput } | null>(null);
  const [weatherResult, setWeatherResult] = useState<{ record: AdvisoryRecord; output: WeatherAlertOutput } | null>(null);

  const plotsQuery = useQuery({
    queryKey: ['plots'],
    queryFn: () => apiRequest<FarmPlot[]>('/plots'),
  });

  const plots = plotsQuery.data ?? [];
  const activePlotId = plotId || plots[0]?.id || '';

  const handleIrrigation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlotId) return;
    setSubmittingIrr(true);
    try {
      const record = await apiRequest<AdvisoryRecord>('/advisories/irrigation', {
        method: 'POST',
        body: {
          plot_id: activePlotId,
          crop_name: cropName.trim(),
          growth_stage: growthStage,
          moisture_pct: moisturePct ? Number(moisturePct) : undefined,
          days_since_last_irrigation: daysSince ? Number(daysSince) : undefined,
          weather: rainForecast7d
            ? { rainfall_forecast_mm_7d: Number(rainForecast7d) }
            : undefined,
        },
      });
      setIrrResult({ record, output: record.ai_output as unknown as IrrigationOutput });
      void queryClient.invalidateQueries({ queryKey: ['advisories'] });
      notify('Smart irrigation schedule generated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Irrigation advisory failed.', 'error');
    } finally {
      setSubmittingIrr(false);
    }
  };

  const handleWeather = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlotId) return;
    setSubmittingWeather(true);
    try {
      const weatherPayload =
        tempC || humidityPct || windKph || rainForecast7d
          ? {
              temperature_c: tempC ? Number(tempC) : undefined,
              humidity_pct: humidityPct ? Number(humidityPct) : undefined,
              wind_kph: windKph ? Number(windKph) : undefined,
              rainfall_forecast_mm_7d: rainForecast7d ? Number(rainForecast7d) : undefined,
            }
          : undefined;

      const record = await apiRequest<AdvisoryRecord>('/advisories/weather', {
        method: 'POST',
        body: {
          plot_id: activePlotId,
          active_crops: activeCrops
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          weather: weatherPayload,
        },
      });
      setWeatherResult({ record, output: record.ai_output as unknown as WeatherAlertOutput });
      void queryClient.invalidateQueries({ queryKey: ['advisories'] });
      notify('Weather monitoring alerts generated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Weather advisory failed.', 'error');
    } finally {
      setSubmittingWeather(false);
    }
  };

  if (!plotsQuery.isLoading && plots.length === 0) {
    return (
      <EmptyState
        icon={CloudRain}
        title="Add a farm plot first"
        description="Smart irrigation and weather alerts use your plot soil texture, irrigation method, and GPS coordinates."
        action={<Link to="/plots" className="btn-primary">Go to Farm Plots</Link>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Smart Irrigation & Weather</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Optimize water use and respond proactively to heat, rain, wind, and disease-favorable weather.
          </p>
        </div>
        <select
          className="no-print input-field w-full sm:w-64"
          value={activePlotId}
          onChange={(e) => setPlotId(e.target.value)}
        >
          {plots.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.irrigation_method})
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Smart Irrigation */}
        <div className="space-y-4">
          <form onSubmit={handleIrrigation} className="no-print card space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Droplets className="h-4 w-4 text-sky-600" /> Smart Irrigation Scheduler
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label-text">Crop Name *</label>
                <input className="input-field" value={cropName} onChange={(e) => setCropName(e.target.value)} placeholder="e.g., Soybean" required />
              </div>
              <div>
                <label className="label-text">Growth Stage</label>
                <select className="input-field" value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                  <option value="pre_sowing">Pre-sowing</option>
                  <option value="germination">Germination</option>
                  <option value="vegetative">Vegetative</option>
                  <option value="flowering">Flowering</option>
                  <option value="fruiting_grain_fill">Fruiting / Grain Fill</option>
                  <option value="maturity_harvest">Maturity / Harvest</option>
                </select>
              </div>
              <div>
                <label className="label-text">Soil Moisture (%)</label>
                <input type="number" min="0" max="100" className="input-field" value={moisturePct} onChange={(e) => setMoisturePct(e.target.value)} placeholder="e.g., 22" />
              </div>
              <div>
                <label className="label-text">Days Since Last Watering</label>
                <input type="number" min="0" max="90" className="input-field" value={daysSince} onChange={(e) => setDaysSince(e.target.value)} placeholder="e.g., 5" />
              </div>
            </div>
            <div>
              <label className="label-text">7-Day Forecast Rainfall (mm, optional)</label>
              <input type="number" min="0" className="input-field" value={rainForecast7d} onChange={(e) => setRainForecast7d(e.target.value)} placeholder="e.g., 14" />
            </div>
            <button type="submit" disabled={submittingIrr} className="btn-primary w-full">
              {submittingIrr ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate Irrigation Decision
            </button>
          </form>

          {irrResult ? (
            <AdvisoryResultCard
              title={`Action: ${irrResult.output.action.replace('_', ' ').toUpperCase()}`}
              severity={irrResult.record.severity}
              timestamp={irrResult.record.created_at}
            >
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-sky-50 p-3">
                  <p className="text-sky-700">Depth</p>
                  <p className="mt-0.5 text-lg font-bold text-sky-900">{irrResult.output.recommended_mm} mm</p>
                </div>
                <div className="rounded-lg bg-sky-50 p-3">
                  <p className="text-sky-700">Next Window</p>
                  <p className="mt-0.5 text-lg font-bold text-sky-900">{irrResult.output.next_window_hours} h</p>
                </div>
                <div className="rounded-lg bg-sky-50 p-3">
                  <p className="text-sky-700">Frequency</p>
                  <p className="mt-0.5 text-lg font-bold text-sky-900">{irrResult.output.frequency_days} d</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-700">{irrResult.output.rationale}</p>
              <p className="mt-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-900">
                <strong>Water-saving tip:</strong> {irrResult.output.water_saving_tip}
              </p>
            </AdvisoryResultCard>
          ) : null}
        </div>

        {/* Weather Monitoring */}
        <div className="space-y-4">
          <form onSubmit={handleWeather} className="no-print card space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CloudRain className="h-4 w-4 text-amber-600" /> Weather Monitoring & Alerts
            </h2>
            <p className="text-xs text-slate-500">
              Leave weather fields blank to auto-fetch live Open-Meteo data when your plot has GPS coordinates.
            </p>
            <div>
              <label className="label-text">Active Crops (comma-separated)</label>
              <input className="input-field" value={activeCrops} onChange={(e) => setActiveCrops(e.target.value)} placeholder="e.g., Wheat, Mustard, Onion" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label-text">Temp (°C)</label>
                <input type="number" step="0.1" className="input-field" value={tempC} onChange={(e) => setTempC(e.target.value)} placeholder="Auto" />
              </div>
              <div>
                <label className="label-text">Humidity (%)</label>
                <input type="number" min="0" max="100" className="input-field" value={humidityPct} onChange={(e) => setHumidityPct(e.target.value)} placeholder="Auto" />
              </div>
              <div>
                <label className="label-text">Wind (km/h)</label>
                <input type="number" min="0" className="input-field" value={windKph} onChange={(e) => setWindKph(e.target.value)} placeholder="Auto" />
              </div>
            </div>
            <button type="submit" disabled={submittingWeather} className="btn-primary w-full">
              {submittingWeather ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Analyze Weather Risks
            </button>
          </form>

          {weatherResult ? (
            <AdvisoryResultCard
              title="Weather Risk Alerts"
              severity={weatherResult.record.severity}
              timestamp={weatherResult.record.created_at}
            >
              <div className="space-y-3">
                {weatherResult.output.alerts.map((alert, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{alert.hazard}</span>
                      <SeverityBadge severity={alert.severity} />
                    </div>
                    <p className="mt-1 text-slate-500">Window: {alert.window}</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
                      {alert.action_items.map((act, idx) => (
                        <li key={idx}>{act}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              {weatherResult.output.field_work_windows.length > 0 ? (
                <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
                  <strong>Safe Field-Work Windows:</strong>{' '}
                  {weatherResult.output.field_work_windows.join(' · ')}
                </div>
              ) : null}
            </AdvisoryResultCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}

