import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarRange, Loader2, Sparkles } from 'lucide-react';
import type { FarmPlot, SeasonalPlanRecord } from '@shared/schemas';
import { apiRequest } from '../lib/api';
import { SeasonalTimeline } from '../components/Plans/SeasonalTimeline';
import { EmptyState } from '../components/Common/EmptyState';
import { useToast } from '../components/Common/Toast';

export function PlansPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [plotId, setPlotId] = useState('');
  const [targetCrop, setTargetCrop] = useState('');
  const [season, setSeason] = useState('kharif');
  const [sowingDate, setSowingDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const plotsQuery = useQuery({
    queryKey: ['plots'],
    queryFn: () => apiRequest<FarmPlot[]>('/plots'),
  });

  const plansQuery = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiRequest<SeasonalPlanRecord[]>('/plans/seasonal'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: string[] }) =>
      apiRequest<SeasonalPlanRecord>(`/plans/seasonal/${id}/tasks`, {
        method: 'PATCH',
        body: { completed_tasks: completed },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err) => {
      notify(err instanceof Error ? err.message : 'Failed to update task.', 'error');
    },
  });

  const plots = plotsQuery.data ?? [];
  const plans = plansQuery.data ?? [];
  const activePlotId = plotId || plots[0]?.id || '';
  const activePlan =
    plans.find((p) => p.id === selectedPlanId) ?? plans[0] ?? null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlotId) return;
    setSubmitting(true);
    try {
      const created = await apiRequest<SeasonalPlanRecord>('/plans/seasonal', {
        method: 'POST',
        body: {
          plot_id: activePlotId,
          target_crop: targetCrop.trim(),
          season,
          sowing_date: sowingDate,
          notes: notes.trim() || undefined,
        },
      });
      setSelectedPlanId(created.id);
      setTargetCrop('');
      setNotes('');
      void queryClient.invalidateQueries({ queryKey: ['plans'] });
      void queryClient.invalidateQueries({ queryKey: ['advisories'] });
      notify('Seasonal farming plan generated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not generate plan.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTask = (taskKey: string) => {
    if (!activePlan) return;
    const current = new Set(activePlan.completed_tasks ?? []);
    if (current.has(taskKey)) current.delete(taskKey);
    else current.add(taskKey);
    toggleMutation.mutate({
      id: activePlan.id,
      completed: Array.from(current),
    });
  };

  if (!plotsQuery.isLoading && plots.length === 0) {
    return (
      <EmptyState
        icon={CalendarRange}
        title="Add a farm plot first"
        description="Seasonal farming plans use your plot's soil texture, area, and irrigation configuration."
        action={<Link to="/plots" className="btn-primary">Go to Farm Plots</Link>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Seasonal Farming Plans</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Generate end-to-end sowing-to-harvest timelines and track field execution phase by phase.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="no-print card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label-text">Farm Plot *</label>
            <select className="input-field" value={activePlotId} onChange={(e) => setPlotId(e.target.value)}>
              {plots.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Target Crop *</label>
            <input className="input-field" value={targetCrop} onChange={(e) => setTargetCrop(e.target.value)} placeholder="e.g., Rice (Basmati)" required />
          </div>
          <div>
            <label className="label-text">Season</label>
            <select className="input-field" value={season} onChange={(e) => setSeason(e.target.value)}>
              <option value="kharif">Kharif</option>
              <option value="rabi">Rabi</option>
              <option value="zaid">Zaid</option>
              <option value="spring">Spring</option>
              <option value="summer">Summer</option>
              <option value="autumn">Autumn</option>
              <option value="winter">Winter</option>
              <option value="year_round">Year-round</option>
            </select>
          </div>
          <div>
            <label className="label-text">Sowing Date *</label>
            <input type="date" className="input-field" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} required />
          </div>
        </div>
        <div>
          <label className="label-text">Notes (optional)</label>
          <input className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Labor limits, seed variety, organic focus..." />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate Seasonal Plan
        </button>
      </form>

      {plans.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-4">
          <div className="no-print space-y-2 lg:col-span-1">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Saved Plans</h2>
            {plans.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlanId(p.id)}
                className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                  activePlan?.id === p.id
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <p className="font-bold text-slate-900">{p.crop_name}</p>
                <p className="mt-0.5 capitalize text-slate-500">
                  {p.season} · {p.sowing_date}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-3">
            {activePlan ? (
              <SeasonalTimeline
                plan={activePlan}
                onToggleTask={handleToggleTask}
                saving={toggleMutation.isPending}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

