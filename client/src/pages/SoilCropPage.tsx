import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, Loader2, Sparkles, Sprout, Wheat } from 'lucide-react';
import type {
  AdvisoryRecord,
  CropRecommendationOutput,
  FarmPlot,
  FertilizerOutput,
  SoilHealthOutput,
} from '@shared/schemas';
import { apiRequest } from '../lib/api';
import { AdvisoryResultCard } from '../components/Advisories/AdvisoryResultCard';
import { EmptyState } from '../components/Common/EmptyState';
import { useToast } from '../components/Common/Toast';

type Tab = 'soil_health' | 'crop_recommendation' | 'fertilizer';

export function SoilCropPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('soil_health');
  const [plotId, setPlotId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Soil form
  const [ph, setPh] = useState('6.5');
  const [n, setN] = useState('');
  const [p, setP] = useState('');
  const [k, setK] = useState('');
  const [om, setOm] = useState('');
  const [ec, setEc] = useState('');
  const [moisture, setMoisture] = useState('');
  const [targetCropSoil, setTargetCropSoil] = useState('');

  // Crop rec form
  const [season, setSeason] = useState('kharif');
  const [climateZone, setClimateZone] = useState('');
  const [targetMarket, setTargetMarket] = useState('');
  const [previousCrop, setPreviousCrop] = useState('');

  // Fertilizer form
  const [fertCrop, setFertCrop] = useState('');
  const [yieldGoal, setYieldGoal] = useState('');
  const [growthStage, setGrowthStage] = useState('pre_sowing');
  const [organicPref, setOrganicPref] = useState(false);

  const [notes, setNotes] = useState('');
  const [soilResult, setSoilResult] = useState<{ record: AdvisoryRecord; output: SoilHealthOutput } | null>(null);
  const [cropResult, setCropResult] = useState<{ record: AdvisoryRecord; output: CropRecommendationOutput } | null>(null);
  const [fertResult, setFertResult] = useState<{ record: AdvisoryRecord; output: FertilizerOutput } | null>(null);

  const plotsQuery = useQuery({
    queryKey: ['plots'],
    queryFn: () => apiRequest<FarmPlot[]>('/plots'),
  });

  const plots = plotsQuery.data ?? [];
  const activePlotId = plotId || plots[0]?.id || '';

  const handleSoilSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlotId) return;
    setSubmitting(true);
    try {
      const record = await apiRequest<AdvisoryRecord>('/advisories/soil-health', {
        method: 'POST',
        body: {
          plot_id: activePlotId,
          ph: Number(ph),
          nitrogen_ppm: n ? Number(n) : undefined,
          phosphorus_ppm: p ? Number(p) : undefined,
          potassium_ppm: k ? Number(k) : undefined,
          organic_matter_pct: om ? Number(om) : undefined,
          ec_ds_m: ec ? Number(ec) : undefined,
          moisture_pct: moisture ? Number(moisture) : undefined,
          target_crop: targetCropSoil.trim() || undefined,
          notes: notes.trim() || undefined,
        },
      });
      setSoilResult({ record, output: record.ai_output as unknown as SoilHealthOutput });
      void queryClient.invalidateQueries({ queryKey: ['advisories'] });
      notify('Soil health analysis generated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Soil analysis failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCropSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlotId) return;
    setSubmitting(true);
    try {
      const record = await apiRequest<AdvisoryRecord>('/advisories/crop-recommendation', {
        method: 'POST',
        body: {
          plot_id: activePlotId,
          season,
          climate_zone: climateZone.trim() || undefined,
          target_market: targetMarket.trim() || undefined,
          previous_crop: previousCrop.trim() || undefined,
          notes: notes.trim() || undefined,
        },
      });
      setCropResult({ record, output: record.ai_output as unknown as CropRecommendationOutput });
      void queryClient.invalidateQueries({ queryKey: ['advisories'] });
      notify('Crop recommendations generated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Crop recommendation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFertSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlotId) return;
    setSubmitting(true);
    try {
      const record = await apiRequest<AdvisoryRecord>('/advisories/fertilizer', {
        method: 'POST',
        body: {
          plot_id: activePlotId,
          target_crop: fertCrop.trim(),
          yield_goal_t_ha: yieldGoal ? Number(yieldGoal) : undefined,
          growth_stage: growthStage,
          organic_preference: organicPref,
          notes: notes.trim() || undefined,
        },
      });
      setFertResult({ record, output: record.ai_output as unknown as FertilizerOutput });
      void queryClient.invalidateQueries({ queryKey: ['advisories'] });
      notify('Fertilizer schedule generated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Fertilizer advisory failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!plotsQuery.isLoading && plots.length === 0) {
    return (
      <EmptyState
        icon={FlaskConical}
        title="Add a farm plot first"
        description="Soil health, crop selection, and fertilizer calculations require at least one farm plot."
        action={<Link to="/plots" className="btn-primary">Go to Farm Plots</Link>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Soil, Crop & Fertilizer Studio</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Diagnose soil deficiencies, rank suitable crops, and generate balanced NPK split schedules.
        </p>
      </div>

      {/* Mode Tabs + Plot Selector */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'soil_health' as Tab, label: 'Soil Health', icon: FlaskConical },
            { id: 'crop_recommendation' as Tab, label: 'Crop Recommendation', icon: Wheat },
            { id: 'fertilizer' as Tab, label: 'Fertilizer (NPK)', icon: Sprout },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === id
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <select
          className="input-field w-full sm:w-64"
          value={activePlotId}
          onChange={(e) => setPlotId(e.target.value)}
        >
          {plots.map((plot) => (
            <option key={plot.id} value={plot.id}>
              {plot.name} ({plot.soil_texture}, {plot.area_hectares} ha)
            </option>
          ))}
        </select>
      </div>

      {/* Forms */}
      {tab === 'soil_health' ? (
        <form onSubmit={handleSoilSubmit} className="no-print card space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="label-text">Soil pH (3.5–10.0) *</label>
              <input type="number" step="0.1" min="3.5" max="10" className="input-field" value={ph} onChange={(e) => setPh(e.target.value)} required />
            </div>
            <div>
              <label className="label-text">Nitrogen (ppm)</label>
              <input type="number" step="0.1" min="0" className="input-field" value={n} onChange={(e) => setN(e.target.value)} placeholder="e.g., 42" />
            </div>
            <div>
              <label className="label-text">Phosphorus (ppm)</label>
              <input type="number" step="0.1" min="0" className="input-field" value={p} onChange={(e) => setP(e.target.value)} placeholder="e.g., 18" />
            </div>
            <div>
              <label className="label-text">Potassium (ppm)</label>
              <input type="number" step="0.1" min="0" className="input-field" value={k} onChange={(e) => setK(e.target.value)} placeholder="e.g., 160" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="label-text">Organic Matter (%)</label>
              <input type="number" step="0.1" min="0" max="100" className="input-field" value={om} onChange={(e) => setOm(e.target.value)} placeholder="e.g., 2.4" />
            </div>
            <div>
              <label className="label-text">EC (dS/m)</label>
              <input type="number" step="0.1" min="0" className="input-field" value={ec} onChange={(e) => setEc(e.target.value)} placeholder="e.g., 0.8" />
            </div>
            <div>
              <label className="label-text">Moisture (%)</label>
              <input type="number" step="0.1" min="0" max="100" className="input-field" value={moisture} onChange={(e) => setMoisture(e.target.value)} placeholder="e.g., 28" />
            </div>
            <div>
              <label className="label-text">Target Crop (optional)</label>
              <input className="input-field" value={targetCropSoil} onChange={(e) => setTargetCropSoil(e.target.value)} placeholder="e.g., Wheat" />
            </div>
          </div>
          <div>
            <label className="label-text">Notes</label>
            <input className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Visible crusting, yellowing, waterlogging..." />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Run Soil Health Analysis
          </button>
        </form>
      ) : null}

      {tab === 'crop_recommendation' ? (
        <form onSubmit={handleCropSubmit} className="no-print card space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label-text">Season *</label>
              <select className="input-field" value={season} onChange={(e) => setSeason(e.target.value)}>
                <option value="kharif">Kharif (Monsoon)</option>
                <option value="rabi">Rabi (Winter)</option>
                <option value="zaid">Zaid (Summer)</option>
                <option value="spring">Spring</option>
                <option value="summer">Summer</option>
                <option value="autumn">Autumn</option>
                <option value="winter">Winter</option>
                <option value="year_round">Year-round</option>
              </select>
            </div>
            <div>
              <label className="label-text">Climate Zone</label>
              <input className="input-field" value={climateZone} onChange={(e) => setClimateZone(e.target.value)} placeholder="e.g., Semi-arid tropical" />
            </div>
            <div>
              <label className="label-text">Target Market</label>
              <input className="input-field" value={targetMarket} onChange={(e) => setTargetMarket(e.target.value)} placeholder="e.g., Local mandi / export" />
            </div>
            <div>
              <label className="label-text">Previous Crop</label>
              <input className="input-field" value={previousCrop} onChange={(e) => setPreviousCrop(e.target.value)} placeholder="For rotation advice" />
            </div>
          </div>
          <div>
            <label className="label-text">Constraints / Notes</label>
            <input className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Budget limits, labor availability, preferred crops..." />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Generate Crop Recommendations
          </button>
        </form>
      ) : null}

      {tab === 'fertilizer' ? (
        <form onSubmit={handleFertSubmit} className="no-print card space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Target Crop *</label>
              <input className="input-field" value={fertCrop} onChange={(e) => setFertCrop(e.target.value)} placeholder="e.g., Tomato" required />
            </div>
            <div>
              <label className="label-text">Yield Goal (t/ha)</label>
              <input type="number" step="0.1" min="0.1" className="input-field" value={yieldGoal} onChange={(e) => setYieldGoal(e.target.value)} placeholder="e.g., 35" />
            </div>
            <div>
              <label className="label-text">Current Growth Stage</label>
              <select className="input-field" value={growthStage} onChange={(e) => setGrowthStage(e.target.value)}>
                <option value="pre_sowing">Pre-sowing</option>
                <option value="germination">Germination</option>
                <option value="vegetative">Vegetative</option>
                <option value="flowering">Flowering</option>
                <option value="fruiting_grain_fill">Fruiting / Grain Fill</option>
                <option value="maturity_harvest">Maturity / Harvest</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={organicPref} onChange={(e) => setOrganicPref(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-700" />
            Prioritize organic / integrated amendments
          </label>
          <div>
            <label className="label-text">Notes</label>
            <input className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Available FYM, compost, drip fertigation..." />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Calculate NPK Schedule
          </button>
        </form>
      ) : null}

      {/* Structured AI Outputs */}
      {tab === 'soil_health' && soilResult ? (
        <AdvisoryResultCard
          title={soilResult.record.title}
          subtitle={`Retest in ${soilResult.output.retest_interval_weeks} weeks`}
          severity={soilResult.output.severity}
          timestamp={soilResult.record.created_at}
        >
          <p className="text-sm text-slate-700">{soilResult.output.summary}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Nutrient</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {soilResult.output.deficiencies.map((d, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-semibold text-slate-900">{d.nutrient}</td>
                    <td className="px-3 py-2 capitalize">{d.status}</td>
                    <td className="px-3 py-2 text-slate-600">{d.evidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Recommended Amendments</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {soilResult.output.soil_amendments.map((a, i) => (
                <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-semibold text-slate-900">{a.product_or_practice}</p>
                  <p className="mt-1 text-slate-600">Rate: <strong>{a.rate_per_hectare}</strong></p>
                  <p className="text-slate-600">Timing: {a.timing}</p>
                </div>
              ))}
            </div>
          </div>
        </AdvisoryResultCard>
      ) : null}

      {tab === 'crop_recommendation' && cropResult ? (
        <AdvisoryResultCard
          title={cropResult.record.title}
          timestamp={cropResult.record.created_at}
        >
          <div className="grid gap-4 md:grid-cols-2">
            {cropResult.output.recommendations.map((rec, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-base font-bold text-slate-900">{rec.crop_name}</h4>
                    <p className="text-xs text-slate-500">{rec.variety_note}</p>
                  </div>
                  <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-800">
                    {Math.round(rec.suitability_score)}% fit
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-700">{rec.rationale}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium text-slate-600">
                  <span className="rounded bg-slate-100 px-2 py-0.5">Yield: {rec.expected_yield_t_ha}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 capitalize">Water: {rec.water_need}</span>
                </div>
                {rec.key_risks.length > 0 ? (
                  <p className="mt-2 text-[11px] text-amber-800">
                    Risks: {rec.key_risks.join(' · ')}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
            <strong>Rotation Note:</strong> {cropResult.output.rotation_note}
          </div>
        </AdvisoryResultCard>
      ) : null}

      {tab === 'fertilizer' && fertResult ? (
        <AdvisoryResultCard
          title={fertResult.record.title}
          severity={fertResult.record.severity}
          timestamp={fertResult.record.created_at}
        >
          <div className="mb-4 grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Nitrogen (N)', value: `${fertResult.output.npk_target_kg_ha.n} kg/ha` },
              { label: 'Phosphorus (P₂O₅)', value: `${fertResult.output.npk_target_kg_ha.p2o5} kg/ha` },
              { label: 'Potassium (K₂O)', value: `${fertResult.output.npk_target_kg_ha.k2o} kg/ha` },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-brand-50 p-3">
                <p className="text-[11px] font-medium text-brand-700">{item.label}</p>
                <p className="mt-0.5 text-lg font-bold text-brand-900">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Stage</th>
                  <th className="px-3 py-2">Timing (DAS)</th>
                  <th className="px-3 py-2">Formulation</th>
                  <th className="px-3 py-2">Rate (kg/ha)</th>
                  <th className="px-3 py-2">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fertResult.output.schedule.map((row, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 font-semibold text-slate-900">{row.stage}</td>
                    <td className="px-3 py-2">{row.timing_days_after_sowing}</td>
                    <td className="px-3 py-2">{row.formulation}</td>
                    <td className="px-3 py-2 font-semibold">{row.rate_kg_ha}</td>
                    <td className="px-3 py-2 text-slate-600">{row.method}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {fertResult.output.warnings.length > 0 ? (
            <ul className="mt-4 list-disc space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 pl-7 text-xs text-amber-900">
              {fertResult.output.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          ) : null}
        </AdvisoryResultCard>
      ) : null}
    </div>
  );
}

