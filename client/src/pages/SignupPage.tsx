import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, Sprout } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function SignupPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [persona, setPersona] = useState<'smallholder' | 'commercial' | 'student' | 'consultant'>('smallholder');
  const [region, setRegion] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    const { data, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          persona,
          region: region.trim() || undefined,
          organization_name: organizationName.trim() || undefined,
        },
      },
    });
    setSubmitting(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    if (data.session) {
      navigate('/dashboard', { replace: true });
    } else {
      setNotice('Account created! Please check your email to confirm your account, then sign in.');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white">
              <Sprout className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">AgriPulse AI</span>
          </Link>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Create your AgriPulse AI account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Select your profile type for tailored agronomic recommendations.
          </p>
        </div>

        {error ? (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {notice ? (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="signup-name">Full Name *</label>
            <input
              id="signup-name"
              className="input-field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Patel"
              required
            />
          </div>

          <div>
            <label className="label-text" htmlFor="signup-email">Email *</label>
            <input
              id="signup-email"
              type="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="farmer@example.com"
              required
            />
          </div>

          <div>
            <label className="label-text" htmlFor="signup-password">Password (min 8 chars) *</label>
            <input
              id="signup-password"
              type="password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="signup-persona">Role / Persona</label>
              <select
                id="signup-persona"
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
            <div>
              <label className="label-text" htmlFor="signup-region">Region / State</label>
              <input
                id="signup-region"
                className="input-field"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g., Maharashtra"
              />
            </div>
          </div>

          {persona === 'consultant' || persona === 'commercial' ? (
            <div>
              <label className="label-text" htmlFor="signup-org">Organization / Farm Name</label>
              <input
                id="signup-org"
                className="input-field"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="GreenValley Agri Advisory"
              />
            </div>
          ) : null}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create Account
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

