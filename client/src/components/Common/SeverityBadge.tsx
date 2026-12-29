type Severity = 'low' | 'moderate' | 'high' | 'critical';

const SEVERITY_MAP: Record<Severity, { label: string; classes: string }> = {
  low: {
    label: 'Low Risk',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  moderate: {
    label: 'Moderate',
    classes: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
  high: {
    label: 'High Risk',
    classes: 'bg-orange-50 text-orange-800 ring-orange-200',
  },
  critical: {
    label: 'Critical',
    classes: 'bg-red-50 text-red-700 ring-red-200',
  },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const cfg = SEVERITY_MAP[severity] ?? SEVERITY_MAP.low;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}

