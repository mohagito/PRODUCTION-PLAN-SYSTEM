import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
} from 'lucide-react';
import type { PlanStatus } from '../../types/aps';

export function PlanStatusLabel({ status }: { status: PlanStatus }) {
  const config: Record<
    PlanStatus,
    { text: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    Completed: { text: 'Completed', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
    'On Track': { text: 'On Track', colorClass: 'text-teal-700', Icon: CheckCircle2 },
    'At Risk': { text: 'At Risk', colorClass: 'text-amber-700', Icon: AlertTriangle },
    Shortage: { text: 'Shortage', colorClass: 'text-red-700', Icon: XCircle },
    Overplanned: { text: 'Overplanned', colorClass: 'text-blue-700', Icon: Info },
  };

  const { text, colorClass, Icon } = config[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

export function SemanticStatusLabel({
  label,
  tone,
}: {
  label: string;
  tone: 'good' | 'warn' | 'risk' | 'info' | 'neutral';
}) {
  const styles = {
    good: { color: 'text-emerald-700', Icon: CheckCircle2 },
    warn: { color: 'text-amber-700', Icon: AlertTriangle },
    risk: { color: 'text-red-700', Icon: XCircle },
    info: { color: 'text-blue-700', Icon: Clock },
    neutral: { color: 'text-slate-600', Icon: Info },
  }[tone];

  const Icon = styles.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${styles.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function CapacityMeter({
  percent,
  shift,
  compact = false,
}: {
  percent: number;
  shift?: 'A' | 'B';
  compact?: boolean;
}) {
  const clamped = Math.min(100, Math.max(0, percent));
  let barColor = shift === 'B' ? 'bg-teal-600' : 'bg-blue-600';
  if (percent > 100) barColor = 'bg-red-600';
  else if (percent >= 92) barColor = 'bg-amber-500';

  return (
    <div className={`w-full bg-slate-200/80 rounded-xs overflow-hidden ${compact ? 'h-1.5' : 'h-2'}`}>
      <div
        className={`h-full transition-transform duration-200 origin-left ${barColor}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
}
