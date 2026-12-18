import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import type {
  MaterialItem,
  PlantSettings,
  ReferenceItem,
  WeekSchedule,
} from '../../types/aps';
import {
  calculateDailySummaries,
  calculateWeeklyKpis,
  exportWeekPlanToCsv,
  getMaterialStatus,
  triggerCsvDownload,
} from '../../domain/planningEngine';
import { CapacityMeter, PageHeader } from '../ui/IndustrialPrimitives';

interface ReportsViewProps {
  activeWeek: WeekSchedule;
  references: ReferenceItem[];
  materials: MaterialItem[];
  settings: PlantSettings;
}

export function ReportsView({
  activeWeek,
  references,
  materials,
  settings,
}: ReportsViewProps) {
  const kpis = useMemo(
    () => calculateWeeklyKpis(activeWeek, references, materials, settings),
    [activeWeek, references, materials, settings]
  );

  const daily = useMemo(
    () => calculateDailySummaries(activeWeek.rows, settings),
    [activeWeek.rows, settings]
  );

  const handleExportWeeklyPlan = () => {
    const csv = exportWeekPlanToCsv(activeWeek, references);
    triggerCsvDownload(`production-plan-${activeWeek.id}.csv`, csv);
  };

  const handleExportShortages = () => {
    const headers = ['Material Code', 'Name', 'Supplier', 'On Hand', 'Reserved', 'Net Balance', 'Safety Stock', 'Status'];
    const lines = [headers.join(',')];
    for (const m of materials) {
      const net = m.onHand - m.reservedWeekly;
      lines.push(
        [
          m.code,
          `"${m.name.replace(/"/g, '""')}"`,
          `"${m.supplier.replace(/"/g, '""')}"`,
          m.onHand,
          m.reservedWeekly,
          net,
          m.safetyStock,
          getMaterialStatus(m),
        ].join(',')
      );
    }
    triggerCsvDownload(`material-status-${activeWeek.id}.csv`, lines.join('\n'));
  };

  const handleExportDeliveryRisks = () => {
    const headers = ['Reference', 'Description', 'Customer', 'Objective', 'Planned', 'Remaining', 'Status', 'Reason'];
    const lines = [headers.join(',')];
    for (const r of kpis.deliveryRisks) {
      lines.push(
        [
          r.reference.code,
          `"${r.reference.name.replace(/"/g, '""')}"`,
          `"${r.reference.customer.replace(/"/g, '""')}"`,
          r.plan.customerObjective,
          r.metrics.plannedTotal,
          r.metrics.remaining,
          r.metrics.status,
          `"${r.reason.replace(/"/g, '""')}"`,
        ].join(',')
      );
    }
    triggerCsvDownload(`delivery-risks-${activeWeek.id}.csv`, lines.join('\n'));
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Production Reports & Exports"
        subtitle={`Schedule adherence, shift capacity summary, and CSV export packages for ${activeWeek.label} (${activeWeek.dateRange}) · Demo data`}
      />

      {/* Export Package Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Weekly Shift Plan Matrix
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Full Mon–Sat Shift A &amp; Shift B allocations, actuals, customer objectives, and status across all {kpis.referenceCount} references.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportWeeklyPlan}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0B172A] hover:bg-slate-800 rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Plan CSV</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Material Availability Ledger
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Stock balances, weekly BOM reservations, safety stock thresholds, and identified shortages ({kpis.shortageMaterialsCount} critical).
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportShortages}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Materials CSV</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Customer Delivery Risk Log
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Flagged references with unallocated gaps or constrained BOM coverage ({kpis.deliveryRisks.length} items) for daily escalation meetings.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportDeliveryRisks}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Risk Log CSV</span>
          </button>
        </div>
      </section>

      {/* Daily Shift Planned vs Actual Adherence Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Daily Shift Adherence &amp; Capacity Audit
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Planned volume versus logged actual output across Shift A and Shift B
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11.5px] font-medium text-slate-600">
                <th className="py-3 px-5">Day</th>
                <th className="py-3 px-3 text-right">Shift A Planned</th>
                <th className="py-3 px-3 text-right">Shift B Planned</th>
                <th className="py-3 px-3 text-right">Day Planned</th>
                <th className="py-3 px-3 text-right">Day Actual</th>
                <th className="py-3 px-3 text-right">Day Capacity</th>
                <th className="py-3 px-5 w-[180px]">Capacity Load</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {daily.map((d) => (
                <tr key={d.day} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-sans font-medium text-slate-900">
                    {d.fullLabel}{' '}
                    <span className="font-mono text-xs text-slate-400">
                      {activeWeek.dayDates[d.day]}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right text-blue-800">
                    {d.shiftAPlanned.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right text-teal-800">
                    {d.shiftBPlanned.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-slate-900">
                    {d.totalPlanned.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right text-slate-700">
                    {d.totalActual > 0 ? d.totalActual.toLocaleString() : '—'}
                  </td>
                  <td className="py-3 px-3 text-right text-slate-500">
                    {d.totalCapacity.toLocaleString()}
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2.5">
                      <CapacityMeter percent={d.utilizationPct} compact />
                      <span className="w-11 text-right text-[11px] font-semibold text-slate-700">
                        {d.utilizationPct}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
