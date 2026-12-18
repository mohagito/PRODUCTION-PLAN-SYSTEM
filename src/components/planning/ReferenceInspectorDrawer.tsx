import React, { useState } from 'react';
import { Moon, Plus, Sun, Wand2, X } from 'lucide-react';
import type {
  DayKey,
  MaterialItem,
  PlantSettings,
  ProductionLine,
  ReferenceItem,
  ReferenceWeekPlan,
  ShiftSlotKey,
} from '../../types/aps';
import {
  DAYS,
  SHIFT_SLOTS,
  calculateRowMetrics,
  getMaterialStatus,
} from '../../domain/planningEngine';
import { PlanStatusLabel, SemanticStatusLabel } from '../ui/IndustrialPrimitives';

interface ReferenceInspectorDrawerProps {
  reference: ReferenceItem;
  plan: ReferenceWeekPlan;
  dayDates: Record<DayKey, string>;
  materials: MaterialItem[];
  onClose: () => void;
  onUpdateCell: (referenceId: string, slot: ShiftSlotKey, field: 'planned' | 'actual', value: number) => void;
  onUpdateObjective: (referenceId: string, objective: number) => void;
  onAutoBalanceGap: (referenceId: string) => void;
}

export function ReferenceInspectorDrawer({
  reference,
  plan,
  dayDates,
  materials,
  onClose,
  onUpdateCell,
  onUpdateObjective,
  onAutoBalanceGap,
}: ReferenceInspectorDrawerProps) {
  const metrics = calculateRowMetrics(plan);
  const materialMap = new Map(materials.map((m) => [m.id, m]));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/35 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label={`Reference inspector for ${reference.code}`}
        className="relative z-10 w-full max-w-[540px] bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-base font-bold text-slate-900">
                {reference.code}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <PlanStatusLabel status={metrics.status} />
            </div>
            <h2 className="font-display text-sm font-semibold text-slate-800 mt-1">
              {reference.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {reference.customer} · {reference.line} · {reference.family}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors"
            aria-label="Close inspector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 aps-scroll">
          {/* Summary Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500">Weekly Planned</div>
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                {metrics.plannedTotal.toLocaleString()}
              </div>
              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                Actual: {metrics.actualTotal.toLocaleString()} u
              </div>
            </div>

            <div className="border border-slate-200 rounded-md p-3">
              <label htmlFor="inspector-objective" className="block text-[11px] text-slate-500">
                Customer Objective
              </label>
              <input
                id="inspector-objective"
                type="number"
                min={0}
                step={10}
                value={plan.customerObjective}
                onChange={(e) =>
                  onUpdateObjective(reference.id, Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-0.5 w-full font-mono text-lg font-semibold text-slate-900 tabular-nums bg-slate-50 border border-slate-200 rounded px-2 py-0.5 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500">Remaining Gap</div>
              <div
                className={`font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                  metrics.remaining > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {metrics.remaining.toLocaleString()}
              </div>
              <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                {metrics.coveragePct}% covered
              </div>
            </div>
          </div>

          {metrics.remaining > 0 && (
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-blue-50/70 border border-blue-200 rounded-md">
              <div className="text-xs text-slate-700">
                Unallocated customer demand of{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {metrics.remaining.toLocaleString()} units
                </strong>{' '}
                can be distributed to open Friday/Saturday shifts.
              </div>
              <button
                type="button"
                onClick={() => onAutoBalanceGap(reference.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 transition-colors"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Allocate Gap</span>
              </button>
            </div>
          )}

          {/* Shift-by-Shift Editor */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Mon – Sat Shift Allocations
              </h3>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Std Rate: {reference.standardShiftRate} u/shift · Setup: {reference.setupMinutes}m
              </span>
            </div>

            <div className="border border-slate-200 rounded-md overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-600">
                    <th className="py-2 px-3">Day</th>
                    <th className="py-2 px-2">Shift</th>
                    <th className="py-2 px-3 text-right">Planned (u)</th>
                    <th className="py-2 px-3 text-right">Actual (u)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {DAYS.map((d) =>
                    (['A', 'B'] as const).map((shift) => {
                      const slot = `${d.key}_${shift}` as ShiftSlotKey;
                      const cell = plan.shifts[slot] ?? { planned: 0, actual: 0 };
                      return (
                        <tr key={slot} className="hover:bg-slate-50/70">
                          <td className="py-1.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                            {shift === 'A' ? (
                              <span>
                                {d.shortLabel}{' '}
                                <span className="text-slate-400 font-normal">{dayDates[d.key]}</span>
                              </span>
                            ) : (
                              <span className="text-slate-300">↳</span>
                            )}
                          </td>
                          <td className="py-1.5 px-2 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                shift === 'A' ? 'text-blue-700' : 'text-teal-700'
                              }`}
                            >
                              {shift === 'A' ? (
                                <Sun className="w-3 h-3" aria-hidden="true" />
                              ) : (
                                <Moon className="w-3 h-3" aria-hidden="true" />
                              )}
                              Shift {shift}
                            </span>
                          </td>
                          <td className="py-1.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              step={10}
                              value={cell.planned}
                              onChange={(e) =>
                                onUpdateCell(
                                  reference.id,
                                  slot,
                                  'planned',
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                              aria-label={`${d.fullLabel} Shift ${shift} planned quantity`}
                              className="w-24 text-right font-mono tabular-nums px-2 py-1 border border-slate-200 rounded bg-white focus:outline-none focus:border-blue-600"
                            />
                          </td>
                          <td className="py-1.5 px-3 text-right">
                            <input
                              type="number"
                              min={0}
                              step={10}
                              value={cell.actual}
                              onChange={(e) =>
                                onUpdateCell(
                                  reference.id,
                                  slot,
                                  'actual',
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                              aria-label={`${d.fullLabel} Shift ${shift} actual quantity`}
                              className="w-24 text-right font-mono tabular-nums px-2 py-1 border border-slate-200 rounded bg-slate-50 focus:bg-white focus:outline-none focus:border-teal-600"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* BOM Material Dependencies */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Linked BOM Components
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                BOM Coverage: {plan.materialCoveragePct}%
              </span>
            </div>

            <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
              {reference.bom.map((item) => {
                const mat = materialMap.get(item.materialId);
                if (!mat) return null;
                const status = getMaterialStatus(mat);
                const weeklyReq = Math.round(metrics.plannedTotal * item.quantityPerUnit);
                return (
                  <div key={item.materialId} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-slate-900">{mat.code}</div>
                      <div className="text-slate-600 truncate">{mat.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                        {item.quantityPerUnit} {item.unit}/u · Need {weeklyReq.toLocaleString()} {item.unit} · Stock {mat.onHand.toLocaleString()} {mat.unit}
                      </div>
                    </div>
                    <SemanticStatusLabel
                      label={status}
                      tone={status === 'Sufficient' ? 'good' : status === 'Low Buffer' ? 'warn' : 'risk'}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

interface AddReferenceModalProps {
  existingCodes: string[];
  settings: PlantSettings;
  onClose: () => void;
  onAdd: (newRef: ReferenceItem, objective: number) => void;
}

const LINE_OPTIONS: ProductionLine[] = [
  'Line 1 — Stamping',
  'Line 2 — CNC Machining',
  'Line 3 — Sub-Assembly',
  'Line 4 — Final Assembly',
];

const CUSTOMER_OPTIONS = [
  'Bosch Mobility',
  'Valeo Powertrain',
  'Schneider Electric',
  'Magna Systems',
  'Siemens Energy',
  'Alstom Rail',
];

export function AddReferenceModal({
  existingCodes,
  onClose,
  onAdd,
}: AddReferenceModalProps) {
  const nextNumber = existingCodes.length + 101;
  const [code, setCode] = useState(`REF-${nextNumber}X`);
  const [name, setName] = useState('');
  const [customer, setCustomer] = useState(CUSTOMER_OPTIONS[0]);
  const [line, setLine] = useState<ProductionLine>(LINE_OPTIONS[0]);
  const [family, setFamily] = useState('EV Drivetrain');
  const [objective, setObjective] = useState(900);
  const [rate, setRate] = useState(350);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    if (!trimmedCode || !trimmedName) {
      setError('Reference code and description are required.');
      return;
    }
    if (existingCodes.includes(trimmedCode)) {
      setError(`Reference code ${trimmedCode} already exists.`);
      return;
    }

    const newRef: ReferenceItem = {
      id: `ref-${Date.now()}`,
      code: trimmedCode,
      name: trimmedName,
      customer,
      line,
      family: family.trim() || 'General',
      standardShiftRate: Math.max(50, rate),
      batchSize: 200,
      setupMinutes: 30,
      unitWeightKg: 1.25,
      bom: [
        { materialId: 'mat-01', quantityPerUnit: 0.8, unit: 'kg' },
        { materialId: 'mat-10', quantityPerUnit: 2, unit: 'pcs' },
      ],
    };

    onAdd(newRef, Math.max(0, objective));
    onClose();
  };

  // Ensure SHIFT_SLOTS is referenced consistently if needed
  void SHIFT_SLOTS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-ref-title"
        className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="add-ref-title" className="font-display text-base font-semibold text-slate-900">
              Add Production Reference
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dynamically appends a new reference to the catalog and active weekly schedule
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3 py-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ref-code" className="block text-xs font-medium text-slate-700 mb-1">
                Reference Code
              </label>
              <input
                id="ref-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                required
              />
            </div>
            <div>
              <label htmlFor="ref-customer" className="block text-xs font-medium text-slate-700 mb-1">
                Customer
              </label>
              <select
                id="ref-customer"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
              >
                {CUSTOMER_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ref-name" className="block text-xs font-medium text-slate-700 mb-1">
              Part Description
            </label>
            <input
              id="ref-name"
              type="text"
              placeholder="e.g., High-Voltage Stator Cooling Plate"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ref-line" className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Production Line
              </label>
              <select
                id="ref-line"
                value={line}
                onChange={(e) => setLine(e.target.value as ProductionLine)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-600"
              >
                {LINE_OPTIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ref-family" className="block text-xs font-medium text-slate-700 mb-1">
                Product Family
              </label>
              <input
                id="ref-family"
                type="text"
                value={family}
                onChange={(e) => setFamily(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ref-objective" className="block text-xs font-medium text-slate-700 mb-1">
                Weekly Customer Objective (units)
              </label>
              <input
                id="ref-objective"
                type="number"
                min={0}
                step={10}
                value={objective}
                onChange={(e) => setObjective(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="ref-rate" className="block text-xs font-medium text-slate-700 mb-1">
                Standard Shift Rate (u/shift)
              </label>
              <input
                id="ref-rate"
                type="number"
                min={50}
                step={10}
                value={rate}
                onChange={(e) => setRate(Number(e.target.value) || 300)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add to Schedule</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
