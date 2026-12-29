import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Bug, Loader2, ShieldAlert, Sparkles } from 'lucide-react';
import type { FarmPlot, PestScanRecord } from '@shared/schemas';
import { apiRequest } from '../lib/api';
import { PestScanUploader } from '../components/Advisories/PestScanUploader';
import { AdvisoryResultCard } from '../components/Advisories/AdvisoryResultCard';
import { SeverityBadge } from '../components/Common/SeverityBadge';
import { useToast } from '../components/Common/Toast';

export function PestScanPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [plotId, setPlotId] = useState('');
  const [cropName, setCropName] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [latestScan, setLatestScan] = useState<PestScanRecord | null>(null);

  const plotsQuery = useQuery({
    queryKey: ['plots'],
    queryFn: () => apiRequest<FarmPlot[]>('/plots'),
  });

  const historyQuery = useQuery({
    queryKey: ['pest-scans'],
    queryFn: () => apiRequest<PestScanRecord[]>('/advisories/pest-scans'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      notify('Please select or capture a plant image first.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);
    if (plotId) formData.append('plot_id', plotId);
    if (cropName.trim()) formData.append('crop_name', cropName.trim());
    if (symptoms.trim()) formData.append('symptoms_note', symptoms.trim());

    setSubmitting(true);
    try {
      const scan = await apiRequest<PestScanRecord>('/advisories/pest-scan', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      setLatestScan(scan);
      void queryClient.invalidateQueries({ queryKey: ['pest-scans'] });
      void queryClient.invalidateQueries({ queryKey: ['advisories'] });
      notify('Plant image analyzed successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image diagnosis failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const activeScan = latestScan ?? historyQuery.data?.[0] ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pest & Disease Detection</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Upload a clear leaf or plant photo for multimodal Gemini vision diagnosis and IPM action steps.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className="no-print card space-y-4">
          <PestScanUploader file={file} onChange={setFile} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Farm Plot (optional)</label>
              <select
                className="input-field"
                value={plotId}
                onChange={(e) => setPlotId(e.target.value)}
              >
                <option value="">No specific plot</option>
                {(plotsQuery.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Crop Name</label>
              <input
                className="input-field"
                placeholder="e.g., Tomato, Cotton, Rice"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Observed Symptoms (optional)</label>
            <textarea
              rows={3}
              className="input-field"
              placeholder="Brown spots with yellow halos on lower leaves, spreading after rain..."
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
            />
          </div>

          <button type="submit" disabled={submitting || !file} className="btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {submitting ? 'Analyzing Plant Image...' : 'Detect Pest / Disease'}
          </button>
        </form>

        <div>
          {activeScan ? (
            <AdvisoryResultCard
              title={activeScan.ai_payload.identified_issue}
              subtitle={`${activeScan.ai_payload.issue_type.toUpperCase()} · Confidence: ${Math.round(
                activeScan.ai_payload.confidence * 100
              )}%`}
              severity={activeScan.ai_payload.severity}
              timestamp={activeScan.created_at}
            >
              <div className="space-y-4 text-sm">
                {activeScan.signed_url ? (
                  <img
                    src={activeScan.signed_url}
                    alt={activeScan.diagnosis_summary}
                    className="max-h-56 w-full rounded-lg border border-slate-200 bg-slate-50 object-contain"
                  />
                ) : null}

                {activeScan.ai_payload.requires_lab_confirmation ? (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>Confidence is limited — confirm with a local plant clinic or extension officer before high-cost sprays.</span>
                  </div>
                ) : null}

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Visual Indicators</h4>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-700">
                    {activeScan.ai_payload.visual_indicators.map((cue, i) => (
                      <li key={i}>{cue}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">IPM Action Plan</h4>
                  <div className="mt-2 space-y-2">
                    {activeScan.ai_payload.ipm_actions.map((act, i) => (
                      <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{act.step}</span>
                          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 ring-1 ring-slate-200">
                            {act.urgency.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{act.details}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span><strong>Safety Note:</strong> {activeScan.ai_payload.chemical_safety_note}</span>
                </div>
              </div>
            </AdvisoryResultCard>
          ) : (
            <div className="card flex h-full min-h-[260px] flex-col items-center justify-center text-center text-slate-500">
              <Bug className="mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-medium">No scan results yet</p>
              <p className="mt-1 max-w-xs text-xs">Upload a plant image on the left to inspect diseases, pests, or nutrient stress.</p>
            </div>
          )}
        </div>
      </div>

      {/* Scan History */}
      {(historyQuery.data ?? []).length > 0 ? (
        <section className="no-print card">
          <h2 className="mb-3 text-base font-bold text-slate-900">Previous Plant Scans</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(historyQuery.data ?? []).map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => setLatestScan(scan)}
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5 text-left transition hover:border-brand-400"
              >
                {scan.signed_url ? (
                  <img
                    src={scan.signed_url}
                    alt={scan.diagnosis_summary}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                    <Bug className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900">{scan.diagnosis_summary}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {scan.crop_name ?? 'Crop'} · {new Date(scan.created_at).toLocaleDateString()}
                  </p>
                  <div className="mt-1">
                    <SeverityBadge severity={scan.severity} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

