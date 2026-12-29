import React from 'react';
import { Printer } from 'lucide-react';
import { SeverityBadge } from '../Common/SeverityBadge';

interface AdvisoryResultCardProps {
  title: string;
  subtitle?: string;
  severity?: 'low' | 'moderate' | 'high' | 'critical';
  timestamp?: string;
  children: React.ReactNode;
}

export function AdvisoryResultCard({
  title,
  subtitle,
  severity,
  timestamp,
  children,
}: AdvisoryResultCardProps) {
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            {severity ? <SeverityBadge severity={severity} /> : null}
          </div>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {timestamp ? (
            <span className="text-xs text-slate-400">
              {new Date(timestamp).toLocaleString()}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print btn-secondary px-2.5 py-1.5 text-xs"
            title="Print advisory report"
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
        </div>
      </div>
      <div>{children}</div>
    </section>
  );
}

