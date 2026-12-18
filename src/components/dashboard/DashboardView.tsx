import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarRange, PackageCheck, Truck } from 'lucide-react';
import type {
  IncomingMaterialDelivery,
  MaterialItem,
  NavigationRoute,
  PlantSettings,
  ProductionLine,
  ReferenceItem,
  WeekSchedule,
} from '../../types/aps';
import {
  calculateDailySummaries,
  calculateRowMetrics,
  calculateWeeklyKpis,
} from '../../domain/planningEngine';
import {
  CapacityMeter,
  PageHeader,
  PlanStatusLabel,
  SemanticStatusLabel,
} from '../ui/IndustrialPrimitives';

interface DashboardViewProps {
  activeWeek: WeekSchedule;
  references: ReferenceItem[];
  materials: MaterialItem[];
  incomingMaterials: IncomingMaterialDelivery[];
  settings: PlantSettings;
  onNavigate: (route: NavigationRoute) => void;
  onInspectReferenceOnBoard: (referenceId: string) => void;
}

const LINES: ProductionLine[] = [
  'Line 1 — Stamping',
  'Line 2 — CNC Machining',
  'Line 3 — Sub-Assembly',
  'Line 4 — Final Assembly',
];

export function DashboardView({
  activeWeek,
  references,
  materials,
  incomingMaterials,
  settings,
  onNavigate,
  onInspectReferenceOnBoard,
}: DashboardViewProps) {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const kpis = useMemo(
    () => calculateWeeklyKpis(activeWeek, references, materials, settings),
    [activeWeek, references, materials, settings]
  );

  const dailySummaries = useMemo(
    () => calculateDailySummaries(activeWeek.rows, settings),
    [activeWeek.rows, settings]
  );

  const lineBreakdown = useMemo(() => {
    const refMap = new Map(references.map((r) => [r.id, r]));
    return LINES.map((line) => {
      let objective = 0;
      let planned = 0;
      let actual = 0;
      let count = 0;
      for (const row of activeWeek.rows) {
        const ref = refMap.get(row.referenceId);
        if (ref?.line === line) {
          const m = calculateRowMetrics(row);
          objective += row.customerObjective;
          planned += m.plannedTotal;
          actual += m.actualTotal;
          count += 1;
        }
      }
      const coverage = objective > 0 ? Math.round((planned / objective) * 1000) / 10 : 100;
      return { line, objective, planned, actual, count, coverage };
    });
  }, [activeWeek.rows, references]);

  const maxDailyValue = useMemo(() => {
    const maxCap = Math.max(...dailySummaries.map((d) => Math.max(d.totalPlanned, d.totalCapacity)));
    return Math.max(maxCap, 1000);
  }, [dailySummaries]);

  const delayedIncomingCount = incomingMaterials.filter((i) => i.status === 'Delayed').length;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Production Operations Dashboard"
        subtitle={`${activeWeek.label} (${activeWeek.dateRange}) · ${kpis.referenceCount} active references · Demo operational dataset`}
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
            >
              Ask AI Assistant (Demo)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('planning')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>Open Weekly Planning Board</span>
            </button>
          </>
        }
      />

      {/* 6 Executive KPI Metrics Strip (Single-level border, clean tabular typography) */}
      <section aria-label="Weekly key performance indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* 1. Weekly Production Objective */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-600">Weekly Production Objective</span>
            <span>{activeWeek.status} Schedule</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {kpis.weeklyObjective.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">units</span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>{kpis.referenceCount} active references</span>
            <span className="font-mono tabular-nums">Mon – Sat · 12 shifts</span>
          </div>
        </div>

        {/* 2. Planned Production */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-600">Planned Production</span>
            <span className="font-mono font-medium text-blue-700 tabular-nums">
              {kpis.planCoveragePct}% of objective
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {kpis.weeklyPlanned.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">units planned</span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Actual logged: <strong className="font-mono tabular-nums text-slate-900">{kpis.weeklyActual.toLocaleString()} u</strong></span>
            <span className={`font-mono tabular-nums font-medium ${kpis.weeklyRemaining > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {kpis.weeklyRemaining > 0 ? `-${kpis.weeklyRemaining.toLocaleString()} u gap` : 'Fully covered'}
            </span>
          </div>
        </div>

        {/* 3. Material Availability */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-600">Material Availability</span>
            <button
              type="button"
              onClick={() => onNavigate('materials')}
              className="text-blue-700 hover:text-blue-800 font-medium inline-flex items-center gap-0.5"
            >
              <span>Inspect stock</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {kpis.materialAvailabilityPct}%
            </span>
            <span className="text-xs text-slate-500">BOM readiness</span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <SemanticStatusLabel
              label={`${kpis.shortageMaterialsCount} shortages`}
              tone={kpis.shortageMaterialsCount > 0 ? 'risk' : 'good'}
            />
            <span className="text-slate-500 tabular-nums">
              {kpis.lowBufferMaterialsCount} below safety buffer
            </span>
          </div>
        </div>

        {/* 4. Capacity Utilization */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-600">Capacity Utilization</span>
            <span className="font-mono tabular-nums text-slate-600">
              {kpis.totalCapacity.toLocaleString()} u ceiling
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {kpis.capacityUtilizationPct}%
            </span>
            <span className="text-xs text-slate-500">weekly plant load</span>
          </div>
          <div className="mt-3 space-y-1.5">
            <CapacityMeter percent={kpis.capacityUtilizationPct} />
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Shift A / Shift B combined</span>
              <span className={kpis.overloadedShiftCount > 0 ? 'text-red-700 font-medium' : 'text-teal-700 font-medium'}>
                {kpis.overloadedShiftCount > 0
                  ? `${kpis.overloadedShiftCount} shift over capacity`
                  : 'All shifts within ceiling'}
              </span>
            </div>
          </div>
        </div>

        {/* 5. Delivery Risks */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-600">Delivery Risks</span>
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="text-blue-700 hover:text-blue-800 font-medium inline-flex items-center gap-0.5"
            >
              <span>Customer programs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {kpis.deliveryRisks.length}
            </span>
            <span className="text-xs text-slate-500">references flagged</span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <SemanticStatusLabel
              label={`${kpis.shortageCount} shortage · ${kpis.atRiskCount} at risk`}
              tone={kpis.shortageCount > 0 ? 'risk' : kpis.atRiskCount > 0 ? 'warn' : 'good'}
            />
            <span className="font-mono tabular-nums text-slate-600">
              {kpis.weeklyRemaining.toLocaleString()} u unallocated
            </span>
          </div>
        </div>

        {/* 6. Upcoming Incoming Materials */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-600">Upcoming Incoming Materials</span>
            <span>Mon – Sat PO Gate</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {incomingMaterials.length}
            </span>
            <span className="text-xs text-slate-500">scheduled deliveries</span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <SemanticStatusLabel
              label={delayedIncomingCount > 0 ? `${delayedIncomingCount} delayed shipment` : 'All shipments on schedule'}
              tone={delayedIncomingCount > 0 ? 'warn' : 'good'}
            />
            <span className="text-slate-600">
              Next: {incomingMaterials[2]?.expectedDay ?? 'Wed'}
            </span>
          </div>
        </div>
      </section>

      {/* Analytical Row: Daily Shift Load Chart + Line Allocation */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Daily Shift Load Chart */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Daily Shift Capacity &amp; Production Load
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Planned volume across Shift A (Morning) and Shift B (Afternoon/Evening) vs daily capacity ceiling
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" aria-hidden="true" />
                Shift A
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-teal-600 inline-block" aria-hidden="true" />
                Shift B
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 border-t-2 border-dashed border-slate-400 inline-block" aria-hidden="true" />
                Capacity
              </span>
            </div>
          </div>

          <div className="flex-1 pt-5 flex flex-col justify-end">
            <div className="grid grid-cols-6 gap-3 sm:gap-5 items-end h-[220px] px-1">
              {dailySummaries.map((d) => {
                const aHeight = Math.round((d.shiftAPlanned / maxDailyValue) * 180);
                const bHeight = Math.round((d.shiftBPlanned / maxDailyValue) * 180);
                const capPos = Math.round((d.totalCapacity / maxDailyValue) * 180);
                const isHovered = hoveredDay === d.day;

                return (
                  <div
                    key={d.day}
                    onMouseEnter={() => setHoveredDay(d.day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    className="relative flex flex-col items-center h-full justify-end group cursor-pointer"
                    onClick={() => onNavigate('planning')}
                  >
                    {/* Capacity dashed threshold line */}
                    <div
                      className="absolute left-0 right-0 border-t border-dashed border-slate-400/90 pointer-events-none"
                      style={{ bottom: `${capPos + 34}px` }}
                    />

                    {/* Value label */}
                    <div className="text-[11px] font-mono tabular-nums text-slate-600 mb-1.5 font-medium">
                      {d.totalPlanned.toLocaleString()}
                    </div>

                    {/* Stacked Bar */}
                    <div
                      className={`w-full max-w-[54px] flex flex-col-reverse rounded-t-sm overflow-hidden transition-opacity ${
                        hoveredDay && !isHovered ? 'opacity-65' : 'opacity-100'
                      }`}
                    >
                      <div
                        className="bg-blue-600 transition-all"
                        style={{ height: `${Math.max(4, aHeight)}px` }}
                        title={`${d.fullLabel} Shift A: ${d.shiftAPlanned.toLocaleString()} u`}
                      />
                      <div
                        className="bg-teal-600 border-b border-white/40 transition-all"
                        style={{ height: `${Math.max(4, bHeight)}px` }}
                        title={`${d.fullLabel} Shift B: ${d.shiftBPlanned.toLocaleString()} u`}
                      />
                    </div>

                    {/* Day Axis Label */}
                    <div className="mt-2 text-center">
                      <div className="text-xs font-medium text-slate-800">{d.shortLabel}</div>
                      <div
                        className={`text-[11px] font-mono tabular-nums ${
                          d.utilizationPct > 100
                            ? 'text-red-700 font-semibold'
                            : d.utilizationPct >= 92
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }`}
                      >
                        {d.utilizationPct}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Detail Footer */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              {hoveredDay ? (
                (() => {
                  const d = dailySummaries.find((x) => x.day === hoveredDay)!;
                  return (
                    <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                      <span className="font-sans font-semibold text-slate-900">{d.fullLabel}</span>
                      <span>Shift A: {d.shiftAPlanned.toLocaleString()} u</span>
                      <span className="text-slate-300">/</span>
                      <span>Shift B: {d.shiftBPlanned.toLocaleString()} u</span>
                      <span className="text-slate-300">/</span>
                      <span>Capacity: {d.totalCapacity.toLocaleString()} u</span>
                    </div>
                  );
                })()
              ) : (
                <span>Hover a day column for Shift A / Shift B breakdown or click to open the Planning Board.</span>
              )}
              <span className="font-mono tabular-nums text-slate-500">
                Total Planned: {kpis.weeklyPlanned.toLocaleString()} u
              </span>
            </div>
          </div>
        </div>

        {/* Production Line Allocation Summary */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="pb-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Production Line Plan Coverage
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Weekly planned units vs customer objectives grouped by workshop line
              </p>
            </div>

            <div className="divide-y divide-slate-100 mt-2">
              {lineBreakdown.map((item) => (
                <div key={item.line} className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900">{item.line}</div>
                      <div className="text-xs text-slate-500">
                        {item.count} references · Actual logged {item.actual.toLocaleString()} u
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-semibold text-slate-900">
                        {item.planned.toLocaleString()}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          / {item.objective.toLocaleString()}
                        </span>
                      </div>
                      <div
                        className={`text-xs font-medium ${
                          item.coverage < 90
                            ? 'text-red-700'
                            : item.coverage < 98
                              ? 'text-amber-700'
                              : 'text-teal-700'
                        }`}
                      >
                        {item.coverage}% planned
                      </div>
                    </div>
                  </div>
                  <CapacityMeter percent={item.coverage} shift={item.coverage >= 98 ? 'B' : 'A'} compact />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-2 border-t border-slate-100 grid grid-cols-4 gap-2 text-center">
            <div>
              <div className="font-mono text-base font-semibold text-emerald-700 tabular-nums">
                {kpis.completedCount}
              </div>
              <div className="text-[11px] text-slate-500">Completed</div>
            </div>
            <div>
              <div className="font-mono text-base font-semibold text-teal-700 tabular-nums">
                {kpis.onTrackCount}
              </div>
              <div className="text-[11px] text-slate-500">On Track</div>
            </div>
            <div>
              <div className="font-mono text-base font-semibold text-amber-700 tabular-nums">
                {kpis.atRiskCount}
              </div>
              <div className="text-[11px] text-slate-500">At Risk</div>
            </div>
            <div>
              <div className="font-mono text-base font-semibold text-red-700 tabular-nums">
                {kpis.shortageCount}
              </div>
              <div className="text-[11px] text-slate-500">Shortage</div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Operational Tables: Delivery Risks & Incoming Materials */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Delivery Risks Table */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <PackageCheck className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Delivery Risks &amp; Shortfalls
                </h2>
                <p className="text-xs text-slate-500">
                  References requiring shift rebalancing or material expediting
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planning')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Resolve on Board
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11.5px] font-medium text-slate-600">
                  <th className="py-2.5 px-4">Reference</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3 text-right">Planned / Obj</th>
                  <th className="py-2.5 px-3 text-right">Gap</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {kpis.deliveryRisks.slice(0, 6).map((risk) => (
                  <tr
                    key={risk.reference.id}
                    onClick={() => onInspectReferenceOnBoard(risk.reference.id)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-slate-900">
                        {risk.reference.code}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                        {risk.reason}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {risk.reference.customer}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {risk.metrics.plannedTotal.toLocaleString()} / {risk.plan.customerObjective.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-red-700 whitespace-nowrap">
                      {risk.metrics.remaining > 0 ? `-${risk.metrics.remaining.toLocaleString()}` : '0'}
                    </td>
                    <td className="py-3 px-4">
                      <PlanStatusLabel status={risk.metrics.status} />
                    </td>
                  </tr>
                ))}
                {kpis.deliveryRisks.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No delivery risks flagged for {activeWeek.label}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Incoming Materials */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Truck className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Upcoming Incoming Materials
                </h2>
                <p className="text-xs text-slate-500">
                  Scheduled supplier receipts aligned to shift consumption windows
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('materials')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              All Materials
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11.5px] font-medium text-slate-600">
                  <th className="py-2.5 px-4">PO / Material</th>
                  <th className="py-2.5 px-3">Supplier</th>
                  <th className="py-2.5 px-3 text-right">Quantity</th>
                  <th className="py-2.5 px-3">ETA Shift</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {incomingMaterials.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-slate-900">
                        {item.materialCode}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[190px]">
                        {item.poNumber} · {item.materialName}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {item.supplier}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {item.quantity.toLocaleString()} {item.unit}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap font-mono text-[11.5px]">
                      {item.expectedDay} · {item.expectedShift}
                    </td>
                    <td className="py-3 px-4">
                      <SemanticStatusLabel
                        label={item.status}
                        tone={
                          item.status === 'Confirmed'
                            ? 'good'
                            : item.status === 'In Transit'
                              ? 'info'
                              : 'risk'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
