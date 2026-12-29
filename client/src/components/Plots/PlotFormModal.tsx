import React, { useEffect, useState } from 'react';
import { Loader2, MapPin, X } from 'lucide-react';
import { createPlotSchema, type FarmPlot } from '@shared/schemas';

interface PlotFormModalProps {
  open: boolean;
  initial?: FarmPlot | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}

export function PlotFormModal({
  open,
  initial,
  submitting,
  onClose,
  onSubmit,
}: PlotFormModalProps) {
  const [name, setName] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [areaHectares, setAreaHectares] = useState('1');
  const [soilTexture, setSoilTexture] = useState('loam');
  const [irrigationMethod, setIrrigationMethod] = useState('drip');
  const [waterAvailability, setWaterAvailability] = useState('moderate');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setLocationLabel(initial?.location_label ?? '');
    setAreaHectares(initial ? String(initial.area_hectares) : '1');
    setSoilTexture(initial?.soil_texture ?? 'loam');
    setIrrigationMethod(initial?.irrigation_method ?? 'drip');
    setWaterAvailability(initial?.water_availability ?? 'moderate');
    setLatitude(initial?.latitude !== null && initial?.latitude !== undefined ? String(initial.latitude) : '');
    setLongitude(initial?.longitude !== null && initial?.longitude !== undefined ? String(initial.longitude) : '');
    setNotes(initial?.notes ?? '');
    setError(null);
  }, [open, initial]);

  if (!open) return null;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setError(null);
      },
      () => setError('Unable to retrieve GPS coordinates. Enter them manually if needed.')
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      name: name.trim(),
      location_label: locationLabel.trim() || null,
      area_hectares: Number(areaHectares),
      soil_texture: soilTexture,
      irrigation_method: irrigationMethod,
      water_availability: waterAvailability,
      latitude: latitude.trim() ? Number(latitude) : null,
      longitude: longitude.trim() ? Number(longitude) : null,
      notes: notes.trim() || null,
    };

    const parsed = createPlotSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your plot inputs.');
      return;
    }

    try {
      await onSubmit(parsed.data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save plot.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {initial ? 'Edit Farm Plot' : 'Add New Farm Plot'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error ? (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="plot-name">Plot Name *</label>
            <input
              id="plot-name"
              className="input-field"
              placeholder="e.g., North Field Block A"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="plot-loc">Location Label</label>
              <input
                id="plot-loc"
                className="input-field"
                placeholder="District / Village"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
              />
            </div>
            <div>
              <label className="label-text" htmlFor="plot-area">Area (Hectares) *</label>
              <input
                id="plot-area"
                type="number"
                step="0.01"
                min="0.01"
                className="input-field"
                value={areaHectares}
                onChange={(e) => setAreaHectares(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text" htmlFor="plot-soil">Soil Texture</label>
              <select
                id="plot-soil"
                className="input-field"
                value={soilTexture}
                onChange={(e) => setSoilTexture(e.target.value)}
              >
                <option value="loam">Loam</option>
                <option value="clay">Clay</option>
                <option value="sandy">Sandy</option>
                <option value="silt">Silt</option>
                <option value="peat">Peat</option>
                <option value="chalky">Chalky</option>
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="plot-irr">Irrigation</label>
              <select
                id="plot-irr"
                className="input-field"
                value={irrigationMethod}
                onChange={(e) => setIrrigationMethod(e.target.value)}
              >
                <option value="drip">Drip</option>
                <option value="sprinkler">Sprinkler</option>
                <option value="furrow">Furrow</option>
                <option value="flood">Flood</option>
                <option value="rainfed">Rainfed</option>
                <option value="subsurface">Subsurface</option>
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="plot-water">Water Supply</label>
              <select
                id="plot-water"
                className="input-field"
                value={waterAvailability}
                onChange={(e) => setWaterAvailability(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Coordinates (optional, enables live weather)</span>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
              >
                <MapPin className="h-3.5 w-3.5" /> Use My GPS
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                step="0.000001"
                placeholder="Latitude"
                className="input-field"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
              />
              <input
                type="number"
                step="0.000001"
                placeholder="Longitude"
                className="input-field"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label-text" htmlFor="plot-notes">Notes</label>
            <textarea
              id="plot-notes"
              rows={2}
              className="input-field"
              placeholder="Slope, drainage history, previous crop..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {initial ? 'Save Changes' : 'Create Plot'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

