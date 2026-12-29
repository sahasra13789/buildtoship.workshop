import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MapPin, Plus } from 'lucide-react';
import type { FarmPlot } from '@shared/schemas';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../lib/api';
import { PlotCard } from '../components/Plots/PlotCard';
import { PlotFormModal } from '../components/Plots/PlotFormModal';
import { EmptyState } from '../components/Common/EmptyState';
import { useToast } from '../components/Common/Toast';

export function PlotsPage() {
  const { profile } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FarmPlot | null>(null);

  const plotsQuery = useQuery({
    queryKey: ['plots'],
    queryFn: () => apiRequest<FarmPlot[]>('/plots'),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      editing
        ? apiRequest<FarmPlot>(`/plots/${editing.id}`, {
            method: 'PATCH',
            body: payload,
          })
        : apiRequest<FarmPlot>('/plots', {
            method: 'POST',
            body: payload,
          }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plots'] });
      notify(editing ? 'Farm plot updated.' : 'Farm plot created.', 'success');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/plots/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plots'] });
      notify('Farm plot deleted.', 'info');
    },
    onError: (err) => {
      notify(err instanceof Error ? err.message : 'Could not delete plot.', 'error');
    },
  });

  const handleDelete = (plot: FarmPlot) => {
    if (window.confirm(`Delete plot "${plot.name}" and its soil readings?`)) {
      deleteMutation.mutate(plot.id);
    }
  };

  const plots = plotsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Farm Plots</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Configure soil baseline, irrigation method, water availability, and GPS coordinates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> Add Plot
        </button>
      </div>

      {plotsQuery.isLoading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading farm plots...
        </div>
      ) : plots.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No farm plots yet"
          description="Create at least one plot to run soil diagnostics, crop recommendations, irrigation scheduling, and weather alerts."
          action={
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" /> Create First Plot
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plots.map((plot) => (
            <PlotCard
              key={plot.id}
              plot={plot}
              units={profile?.preferred_units ?? 'metric'}
              onEdit={(p) => {
                setEditing(p);
                setModalOpen(true);
              }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <PlotFormModal
        open={modalOpen}
        initial={editing}
        submitting={saveMutation.isPending}
        onClose={() => setModalOpen(false)}
        onSubmit={async (payload) => {
          await saveMutation.mutateAsync(payload);
        }}
      />
    </div>
  );
}

