import React, { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../lib/api';
import { useToast } from '../components/Common/Toast';

export function SettingsPage() {
  const { profile, user, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [fullName, setFullName] = useState('');
  const [persona, setPersona] = useState<'smallholder' | 'commercial' | 'student' | 'consultant'>('smallholder');
  const [organizationName, setOrganizationName] = useState('');
  const [region, setRegion] = useState('');
  const [preferredUnits, setPreferredUnits] = useState<'metric' | 'imperial'>('metric');
  const [weatherAlertsEnabled, setWeatherAlertsEnabled] = useState(true);
  const [emailDigestEnabled, setEmailDigestEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setPersona(profile.persona);
    setOrganizationName(profile.organization_name ?? '');
    setRegion(profile.region ?? '');
    setPreferredUnits(profile.preferred_units);
    setWeatherAlertsEnabled(profile.weather_alerts_enabled);
    setEmailDigestEnabled(profile.email_digest_enabled);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/profile', {
        method: 'PATCH',
        body: {
          full_name: fullName.trim(),
          persona,
          organization_name: organizationName.trim() || null,
          region: region.trim() || null,
          preferred_units: preferredUnits,
          weather_alerts_enabled: weatherAlertsEnabled,
          email_digest_enabled: emailDigestEnabled,
        },
      });
      await refreshProfile();
      notify('Profile preferences saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Update your profile, target role, units, and notification preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="card space-y-4">
        <div>
          <label className="label-text">Account Email</label>
          <input className="input-field" value={user?.email ?? ''} disabled />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="set-name">Full Name</label>
            <input
              id="set-name"
              className="input-field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label-text" htmlFor="set-persona">Role / Persona</label>
            <select
              id="set-persona"
              className="input-field"
              value={persona}
              onChange={(e) => setPersona(e.target.value as typeof persona)}
            >
              <option value="smallholder">Small-scale Farmer</option>
              <option value="commercial">Commercial Farmer</option>
              <option value="student">Agricultural Student</option>
              <option value="consultant">Consultant / Organization</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="set-org">Organization / Farm Name</label>
            <input
              id="set-org"
              className="input-field"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text" htmlFor="set-region">Region / Climate Area</label>
            <input
              id="set-region"
              className="input-field"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label-text" htmlFor="set-units">Preferred Units</label>
          <select
            id="set-units"
            className="input-field sm:w-56"
            value={preferredUnits}
            onChange={(e) => setPreferredUnits(e.target.value as typeof preferredUnits)}
          >
            <option value="metric">Metric (ha, kg/ha, mm, °C)</option>
            <option value="imperial">Imperial (ac, lb/ac, in, °F)</option>
          </select>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-4">
          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={weatherAlertsEnabled}
              onChange={(e) => setWeatherAlertsEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
            />
            Enable proactive weather risk alert generation
          </label>
          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={emailDigestEnabled}
              onChange={(e) => setEmailDigestEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
            />
            Receive weekly advisory summary digest (when email delivery is enabled)
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Preferences
          </button>
        </div>
      </form>
    </div>
  );
}

