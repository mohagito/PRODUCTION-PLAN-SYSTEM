import React, { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CustomerProgram, ReferenceItem, WeekSchedule } from '../../types/aps';
import { calculateRowMetrics } from '../../domain/planningEngine';
import { CapacityMeter, PageHeader, SemanticStatusLabel } from '../ui/IndustrialPrimitives';

interface CustomerProgramsViewProps {
  programs: CustomerProgram[];
  activeWeek: WeekSchedule;
  references: ReferenceItem[];
  onOpenCustomerOnBoard: (customer: string) => void;
}

export function CustomerProgramsView({
  programs,
  activeWeek,
  references,
  onOpenCustomerOnBoard,
}: CustomerProgramsViewProps) {
  const enrichedPrograms = useMemo(() => {
    const planMap = new Map(activeWeek.rows.map((r) => [r.referenceId, r]));
    return programs.map((prog) => {
      const customerRefs = references.filter((r) => r.customer === prog.customer);
      let objective = 0;
      let planned = 0;
      let actual = 0;
      let riskCount = 0;

      for (const ref of customerRefs) {
        const plan = planMap.get(ref.id);
        if (!plan) continue;
        const m = calculateRowMetrics(plan);
        objective += plan.customerObjective;
        planned += m.plannedTotal;
        actual += m.actualTotal;
        if (m.status === 'Shortage' || m.status === 'At Risk') riskCount += 1;
      }

      const remaining = Math.max(0, objective - planned);
      const coveragePct = objective > 0 ? Math.round((planned / objective) * 1000) / 10 : 100;
      return {
        prog,
        refCount: customerRefs.length,
        objective,
        planned,
        actual,
        remaining,
        coveragePct,
        riskCount,
      };
    });
  }, [programs, activeWeek.rows, references]);

  const totals = useMemo(
    () =>
      enrichedPrograms.reduce(
        (acc, p) => ({
          objective: acc.objective + p.objective,
          planned: acc.planned + p.planned,
          remaining: acc.remaining + p.remaining,
        }),
        { objective: 0, planned: 0, remaining: 0 }
      ),
    [enrichedPrograms]
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Customer Programs"
        subtitle={`Active OEM demand programs and EDI call-off alignment for ${activeWeek.label} (${activeWeek.dateRange}) · Demo data`}
      />

      {/* Compact Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div>
          <div className="text-xs text-slate-500">Active OEM Programs</div>
          <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
            {programs.length} accounts
          </div>
        </div>
        <div className="pt-3 sm:pt-0 sm:pl-5">
          <div className="text-xs text-slate-500">Weekly Firm Demand</div>
          <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-0.5">
            {totals.objective.toLocaleString()} u
          </div>
        </div>
        <div className="pt-3 sm:pt-0 sm:pl-5">
          <div className="text-xs text-slate-500">Unallocated Demand Gap</div>
          <div
            className={`font-mono text-xl font-semibold tabular-nums mt-0.5 ${
              totals.remaining > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {totals.remaining.toLocaleString()} u
          </div>
        </div>
      </div>

      {/* Customer Programs Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11.5px] font-medium text-slate-600">
                <th className="py-3 px-5">Customer &amp; Program</th>
                <th className="py-3 px-3">EDI Rev / Sync</th>
                <th className="py-3 px-3">Delivery Gate</th>
                <th className="py-3 px-3 text-right">Refs</th>
                <th className="py-3 px-3 text-right">Weekly Objective</th>
                <th className="py-3 px-3 text-right">Planned</th>
                <th className="py-3 px-3 w-[150px]">Coverage</th>
                <th className="py-3 px-3">Risk Status</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {enrichedPrograms.map((item) => (
                <tr key={item.prog.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="font-semibold text-slate-900">{item.prog.customer}</div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                      {item.prog.programCode} · {item.prog.contactName}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <div className="font-mono text-slate-800">{item.prog.ediRevision}</div>
                    <div className="text-[11px] text-slate-500">{item.prog.lastSyncDate}</div>
                  </td>
                  <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                    {item.prog.deliveryWindow}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {item.refCount}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                    {item.objective.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    {item.planned.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                      <span className="font-medium text-slate-800">{item.coveragePct}%</span>
                      {item.remaining > 0 && (
                        <span className="text-red-700">-{item.remaining.toLocaleString()}</span>
                      )}
                    </div>
                    <CapacityMeter
                      percent={item.coveragePct}
                      shift={item.coveragePct >= 98 ? 'B' : 'A'}
                      compact
                    />
                  </td>
                  <td className="py-3.5 px-3">
                    <SemanticStatusLabel
                      label={
                        item.riskCount === 0
                          ? 'On Schedule'
                          : `${item.riskCount} ref${item.riskCount > 1 ? 's' : ''} at risk`
                      }
                      tone={item.riskCount === 0 ? 'good' : item.remaining > 200 ? 'risk' : 'warn'}
                    />
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenCustomerOnBoard(item.prog.customer)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap"
                    >
                      <span>View Board</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
