import { Droplets, Layers, MapPin, Pencil, Trash2 } from 'lucide-react';
import type { FarmPlot } from '@shared/schemas';

interface PlotCardProps {
  plot: FarmPlot;
  units: 'metric' | 'imperial';
  onEdit: (plot: FarmPlot) => void;
  onDelete: (plot: FarmPlot) => void;
}

export function PlotCard({ plot, units, onEdit, onDelete }: PlotCardProps) {
  const areaLabel =
    units === 'imperial'
      ? `${(plot.area_hectares * 2.47105).toFixed(2)} ac`
      : `${Number(plot.area_hectares).toFixed(2)} ha`;

  return (
    <div className="card flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{plot.name}</h3>
            {plot.location_label ? (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                {plot.location_label}
              </p>
            ) : null}
          </div>
          <span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-800">
            {areaLabel}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-slate-50 p-2.5">
            <dt className="flex items-center gap-1 text-slate-500">
              <Layers className="h-3.5 w-3.5" /> Soil Texture
            </dt>
            <dd className="mt-1 font-semibold capitalize text-slate-800">
              {plot.soil_texture}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-2.5">
            <dt className="flex items-center gap-1 text-slate-500">
              <Droplets className="h-3.5 w-3.5" /> Irrigation
            </dt>
            <dd className="mt-1 font-semibold capitalize text-slate-800">
              {plot.irrigation_method} ({plot.water_availability})
            </dd>
          </div>
        </dl>

        {plot.latitude !== null && plot.longitude !== null ? (
          <p className="mt-3 text-[11px] text-slate-500">
            GPS: {Number(plot.latitude).toFixed(4)}, {Number(plot.longitude).toFixed(4)}
          </p>
        ) : null}

        {plot.notes ? (
          <p className="mt-2 line-clamp-2 text-xs text-slate-600">{plot.notes}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => onEdit(plot)}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(plot)}
          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
}

