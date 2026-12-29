import { CheckCircle2, Circle, Eye, Package } from 'lucide-react';
import type { SeasonalPlanRecord } from '@shared/schemas';

interface SeasonalTimelineProps {
  plan: SeasonalPlanRecord;
  onToggleTask: (taskKey: string) => void;
  saving?: boolean;
}

export function SeasonalTimeline({ plan, onToggleTask, saving }: SeasonalTimelineProps) {
  const completedSet = new Set(plan.completed_tasks ?? []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-50 px-4 py-3 text-sm">
        <div>
          <span className="font-bold text-brand-900">{plan.crop_name}</span>
          <span className="ml-2 rounded bg-white px-2 py-0.5 text-xs font-medium capitalize text-brand-800">
            {plan.season.replace('_', ' ')}
          </span>
        </div>
        <div className="text-xs text-brand-800">
          Sowing: <strong>{plan.sowing_date}</strong>
          {plan.estimated_harvest_date ? (
            <>
              {' · '}Est. Harvest: <strong>{plan.estimated_harvest_date}</strong>
            </>
          ) : null}
          {' · '}Duration: <strong>{plan.plan_json.estimated_duration_days} days</strong>
        </div>
      </div>

      <ol className="space-y-4 border-l-2 border-brand-200 pl-4">
        {plan.plan_json.phases.map((phase, phaseIdx) => (
          <li key={`${phase.phase_name}-${phaseIdx}`} className="relative">
            <span className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 ring-4 ring-white" />
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">{phase.phase_name}</h4>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  Day {phase.start_day}–{phase.end_day}
                </span>
              </div>

              <div className="mt-3 space-y-1.5">
                {phase.tasks.map((task, taskIdx) => {
                  const key = `${phaseIdx}:${taskIdx}`;
                  const done = completedSet.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={saving}
                      onClick={() => onToggleTask(key)}
                      className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-slate-50"
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                      )}
                      <span className={done ? 'text-slate-400 line-through' : 'text-slate-700'}>
                        {task}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                <div>
                  <p className="mb-1 flex items-center gap-1 font-semibold text-slate-600">
                    <Package className="h-3.5 w-3.5" /> Key Inputs
                  </p>
                  <p className="text-slate-600">
                    {phase.inputs.length > 0 ? phase.inputs.join(', ') : 'None required'}
                  </p>
                </div>
                <div>
                  <p className="mb-1 flex items-center gap-1 font-semibold text-slate-600">
                    <Eye className="h-3.5 w-3.5" /> Scouting Focus
                  </p>
                  <p className="text-slate-600">{phase.scouting_focus}</p>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {plan.plan_json.harvest_readiness_signs.length > 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm">
          <p className="font-semibold text-amber-900">Harvest Readiness Signs</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-amber-800">
            {plan.plan_json.harvest_readiness_signs.map((sign, i) => (
              <li key={i}>{sign}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

