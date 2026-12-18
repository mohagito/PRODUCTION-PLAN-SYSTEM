import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import type { MaterialItem, ProductionLine, ReferenceItem, WeekSchedule } from '../../types/aps';
import { calculateRowMetrics, getMaterialStatus } from '../../domain/planningEngine';
import { PageHeader, PlanStatusLabel, SemanticStatusLabel } from '../ui/IndustrialPrimitives';

interface ReferencesBomViewProps {
  references: ReferenceItem[];
  materials: MaterialItem[];
  activeWeek: WeekSchedule;
  onInspectOnBoard: (referenceId: string) => void;
}

const LINES: Array<'All' | ProductionLine> = [
  'All',
  'Line 1 — Stamping',
  'Line 2 — CNC Machining',
  'Line 3 — Sub-Assembly',
  'Line 4 — Final Assembly',
];

export function ReferencesBomView({
  references,
  materials,
  activeWeek,
  onInspectOnBoard,
}: ReferencesBomViewProps) {
  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState<'All' | ProductionLine>('All');
  const [selectedId, setSelectedId] = useState<string>(references[0]?.id ?? '');

  const materialMap = useMemo(() => new Map(materials.map((m) => [m.id, m])), [materials]);
  const planMap = useMemo(
    () => new Map(activeWeek.rows.map((r) => [r.referenceId, r])),
    [activeWeek.rows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return references.filter((ref) => {
      if (lineFilter !== 'All' && ref.line !== lineFilter) return false;
      if (q) {
        const hay = `${ref.code} ${ref.name} ${ref.customer} ${ref.family}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [references, search, lineFilter]);

  const selectedRef = useMemo(
    () => references.find((r) => r.id === selectedId) ?? filtered[0] ?? null,
    [references, selectedId, filtered]
  );

  const selectedPlan = selectedRef ? planMap.get(selectedRef.id) : undefined;
  const selectedMetrics = selectedPlan ? calculateRowMetrics(selectedPlan) : null;

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="References & Bill of Materials"
        subtitle={`Master catalog of ${references.length} industrial references, standard shift rates, and component BOM explosion · Demo data`}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Master Reference List */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 space-y-2.5 bg-slate-50/70">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference code, part, customer..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <select
                aria-label="Filter references by production line"
                value={lineFilter}
                onChange={(e) => setLineFilter(e.target.value as 'All' | ProductionLine)}
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
              >
                {LINES.map((l) => (
                  <option key={l} value={l}>
                    {l === 'All' ? 'All Production Lines' : l}
                  </option>
                ))}
              </select>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                {filtered.length} refs
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto aps-scroll">
            {filtered.map((ref) => {
              const isSelected = selectedRef?.id === ref.id;
              return (
                <button
                  key={ref.id}
                  type="button"
                  onClick={() => setSelectedId(ref.id)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {ref.code}
                    </span>
                    <span className="text-[11px] text-slate-500">{ref.customer}</span>
                  </div>
                  <div className="text-xs text-slate-700 truncate mt-0.5">{ref.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center justify-between">
                    <span>{ref.line}</span>
                    <span className="font-mono tabular-nums">{ref.standardShiftRate} u/shift</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Detail & BOM Explosion */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          {selectedRef ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-lg font-bold text-slate-900">
                      {selectedRef.code}
                    </span>
                    {selectedMetrics && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <PlanStatusLabel status={selectedMetrics.status} />
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-base font-semibold text-slate-800 mt-1">
                    {selectedRef.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedRef.customer} · {selectedRef.family} · {selectedRef.line}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onInspectOnBoard(selectedRef.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Inspect on Planning Board</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Technical Routing Specs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Standard Rate</div>
                  <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                    {selectedRef.standardShiftRate} u/shift
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Optimal Batch</div>
                  <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                    {selectedRef.batchSize} u
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Setup Changeover</div>
                  <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                    {selectedRef.setupMinutes} min
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Unit Mass</div>
                  <div className="font-mono text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                    {selectedRef.unitWeightKg} kg
                  </div>
                </div>
              </div>

              {/* Bill of Materials Table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Bill of Materials (BOM) Structure
                  </h3>
                  {selectedMetrics && (
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {activeWeek.label} Planned: {selectedMetrics.plannedTotal.toLocaleString()} u
                    </span>
                  )}
                </div>

                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-600">
                        <th className="py-2.5 px-4">Component</th>
                        <th className="py-2.5 px-3 text-right">Qty / Unit</th>
                        <th className="py-2.5 px-3 text-right">Weekly Req</th>
                        <th className="py-2.5 px-3 text-right">Stock On Hand</th>
                        <th className="py-2.5 px-4">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedRef.bom.map((line) => {
                        const mat = materialMap.get(line.materialId);
                        if (!mat) return null;
                        const status = getMaterialStatus(mat);
                        const req = Math.round(
                          (selectedMetrics?.plannedTotal ?? 0) * line.quantityPerUnit
                        );
                        return (
                          <tr key={line.materialId}>
                            <td className="py-3 px-4">
                              <div className="font-mono font-semibold text-slate-900">{mat.code}</div>
                              <div className="text-slate-600">{mat.name}</div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                              {line.quantityPerUnit} {line.unit}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                              {req.toLocaleString()} {line.unit}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                              {mat.onHand.toLocaleString()} {mat.unit}
                            </td>
                            <td className="py-3 px-4">
                              <SemanticStatusLabel
                                label={status}
                                tone={
                                  status === 'Sufficient'
                                    ? 'good'
                                    : status === 'Low Buffer'
                                      ? 'warn'
                                      : 'risk'
                                }
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              Select a reference to inspect routing and BOM structure.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
