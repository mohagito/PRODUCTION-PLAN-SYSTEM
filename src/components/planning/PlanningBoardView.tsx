import React, { useMemo, useState } from 'react';
import { AstraPlanningInsights } from './AstraPlanningInsights';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  GanttChart,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Table2,
} from 'lucide-react';
import type {
  DisplayMode,
  IncomingMaterialDelivery,
  MaterialItem,
  PlanStatus,
  PlanningViewMode,
  PlantSettings,
  ProductionLine,
  ReferenceItem,
  ShiftSlotKey,
  WeekSchedule,
} from '../../types/aps';
import {
  DAYS,
  SHIFT_SLOTS,
  calculateRowMetrics,
  calculateShiftSummaries,
  exportWeekPlanToCsv,
  triggerCsvDownload,
} from '../../domain/planningEngine';
import { CapacityMeter, PlanStatusLabel } from '../ui/IndustrialPrimitives';
import { AddReferenceModal, ReferenceInspectorDrawer } from './ReferenceInspectorDrawer';

interface PlanningBoardViewProps {
  weeks: WeekSchedule[];
  activeWeekIndex: number;
  onSelectWeekIndex: (idx: number) => void;
  references: ReferenceItem[];
  materials: MaterialItem[];
  incomingMaterials: IncomingMaterialDelivery[];
  settings: PlantSettings;
  initialCustomerFilter?: string;
  initialInspectReferenceId?: string | null;
  onClearInitialInspect?: () => void;
  onUpdateCell: (
    weekId: string,
    referenceId: string,
    slot: ShiftSlotKey,
    field: 'planned' | 'actual',
    value: number
  ) => void;
  onUpdateObjective: (weekId: string, referenceId: string, objective: number) => void;
  onAutoBalanceGap: (weekId: string, referenceId: string) => void;
  onAddReference: (newRef: ReferenceItem, objective: number) => void;
}

const PRODUCTION_LINES: ProductionLine[] = [
  'Line 1 — Stamping',
  'Line 2 — CNC Machining',
  'Line 3 — Sub-Assembly',
  'Line 4 — Final Assembly',
];

const STATUS_FILTERS: Array<'All' | PlanStatus> = [
  'All',
  'Shortage',
  'At Risk',
  'On Track',
  'Completed',
];

export function PlanningBoardView({
  weeks,
  activeWeekIndex,
  onSelectWeekIndex,
  references,
  materials,
  incomingMaterials,
  settings,
  initialCustomerFilter = 'All',
  initialInspectReferenceId = null,
  onClearInitialInspect,
  onUpdateCell,
  onUpdateObjective,
  onAutoBalanceGap,
  onAddReference,
}: PlanningBoardViewProps) {
  const activeWeek = weeks[activeWeekIndex];

  const [viewMode, setViewMode] = useState<PlanningViewMode>('table');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('comparison');
  const [searchQuery, setSearchQuery] = useState('');
  const [lineFilter, setLineFilter] = useState<'All' | ProductionLine>('All');
  const [customerFilter, setCustomerFilter] = useState<string>(initialCustomerFilter);
  const [statusFilter, setStatusFilter] = useState<'All' | PlanStatus>('All');

  const [editingCell, setEditingCell] = useState<{
    referenceId: string;
    slot: ShiftSlotKey;
  } | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');

  const [inspectedRefId, setInspectedRefId] = useState<string | null>(initialInspectReferenceId);
  const [showAddModal, setShowAddModal] = useState(false);

  const refMap = useMemo(() => new Map(references.map((r) => [r.id, r])), [references]);

  const uniqueCustomers = useMemo(
    () => Array.from(new Set(references.map((r) => r.customer))).sort(),
    [references]
  );

  // Full plant shift summaries (always calculated on all rows of active week for real capacity limits)
  const plantShiftSummaries = useMemo(
    () => calculateShiftSummaries(activeWeek.rows, settings),
    [activeWeek.rows, settings]
  );

  // Enriched & filtered rows
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeWeek.rows
      .map((plan) => {
        const ref = refMap.get(plan.referenceId);
        if (!ref) return null;
        const metrics = calculateRowMetrics(plan);
        return { ref, plan, metrics };
      })
      .filter((entry): entry is NonNullable<typeof entry> => {
        if (!entry) return false;
        if (lineFilter !== 'All' && entry.ref.line !== lineFilter) return false;
        if (customerFilter !== 'All' && entry.ref.customer !== customerFilter) return false;
        if (statusFilter !== 'All' && entry.metrics.status !== statusFilter) return false;
        if (q) {
          const hay = `${entry.ref.code} ${entry.ref.name} ${entry.ref.customer} ${entry.ref.family} ${entry.ref.line}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [activeWeek.rows, refMap, searchQuery, lineFilter, customerFilter, statusFilter]);

  const isFiltered =
    searchQuery.trim() !== '' ||
    lineFilter !== 'All' ||
    customerFilter !== 'All' ||
    statusFilter !== 'All';

  // Totals across currently visible (or all) rows
  const visibleTotals = useMemo(() => {
    const perSlot: Record<ShiftSlotKey, { planned: number; actual: number }> = {} as Record<
      ShiftSlotKey,
      { planned: number; actual: number }
    >;
    for (const { slot } of SHIFT_SLOTS) {
      perSlot[slot] = { planned: 0, actual: 0 };
    }

    let weeklyPlanned = 0;
    let weeklyActual = 0;
    let weeklyObjective = 0;
    let weeklyRemaining = 0;

    for (const { plan, metrics } of filteredEntries) {
      weeklyPlanned += metrics.plannedTotal;
      weeklyActual += metrics.actualTotal;
      weeklyObjective += plan.customerObjective;
      weeklyRemaining += metrics.remaining;
      for (const { slot } of SHIFT_SLOTS) {
        const cell = plan.shifts[slot];
        if (cell) {
          perSlot[slot].planned += cell.planned;
          perSlot[slot].actual += cell.actual;
        }
      }
    }

    const totalCapacity = SHIFT_SLOTS.reduce(
      (sum, { slot }) => sum + plantShiftSummaries[slot].capacity,
      0
    );
    const plantPlannedTotal = SHIFT_SLOTS.reduce(
      (sum, { slot }) => sum + plantShiftSummaries[slot].plannedTotal,
      0
    );

    return {
      perSlot,
      weeklyPlanned,
      weeklyActual,
      weeklyObjective,
      weeklyRemaining,
      coveragePct:
        weeklyObjective > 0 ? Math.round((weeklyPlanned / weeklyObjective) * 1000) / 10 : 100,
      plantUtilizationPct:
        totalCapacity > 0 ? Math.round((plantPlannedTotal / totalCapacity) * 1000) / 10 : 0,
      overloadedShifts: SHIFT_SLOTS.filter(({ slot }) => plantShiftSummaries[slot].isOverCapacity)
        .length,
    };
  }, [filteredEntries, plantShiftSummaries]);

  const startEditingCell = (referenceId: string, slot: ShiftSlotKey, currentVal: number) => {
    setEditingCell({ referenceId, slot });
    setEditDraft(String(currentVal));
  };

  const commitEditingCell = () => {
    if (!editingCell) return;
    const numeric = Math.max(0, Math.round(Number(editDraft) || 0));
    const field = displayMode === 'actual' ? 'actual' : 'planned';
    onUpdateCell(activeWeek.id, editingCell.referenceId, editingCell.slot, field, numeric);
    setEditingCell(null);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setLineFilter('All');
    setCustomerFilter('All');
    setStatusFilter('All');
  };

  const handleExportCsv = () => {
    const csv = exportWeekPlanToCsv(activeWeek, references);
    triggerCsvDownload(`production-plan-${activeWeek.id}.csv`, csv);
  };

  const inspectedEntry = useMemo(() => {
    if (!inspectedRefId) return null;
    const ref = refMap.get(inspectedRefId);
    const plan = activeWeek.rows.find((r) => r.referenceId === inspectedRefId);
    if (!ref || !plan) return null;
    return { ref, plan };
  }, [inspectedRefId, refMap, activeWeek.rows]);

  // Color-coding helper for allocation cells (intensity scaled gently for high legibility)
  const getAllocationCellStyle = (planned: number, shift: 'A' | 'B', isShortageRow: boolean) => {
    if (planned <= 0) {
      return 'bg-white text-slate-300 hover:bg-slate-50';
    }
    if (shift === 'A') {
      if (isShortageRow) return 'bg-blue-50/90 text-blue-950 hover:bg-blue-100/80';
      if (planned >= 400) return 'bg-blue-100/90 text-blue-950 hover:bg-blue-200/80';
      return 'bg-blue-50/75 text-blue-900 hover:bg-blue-100/75';
    } else {
      if (isShortageRow) return 'bg-teal-50/90 text-teal-950 hover:bg-teal-100/80';
      if (planned >= 400) return 'bg-teal-100/85 text-teal-950 hover:bg-teal-200/75';
      return 'bg-teal-50/75 text-teal-900 hover:bg-teal-100/75';
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Board Title & Week Navigation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
              Weekly Production Planning Board
            </h1>
            <span className="text-xs font-medium text-slate-500">
              {activeWeek.status} Schedule · {activeWeek.rows.length} references · Demo data
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Shift A ({settings.shiftAHours}) &amp; Shift B ({settings.shiftBHours}) · Click any shift cell to edit inline or click a reference to open the allocation inspector.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {/* Week Selector Controls */}
          <div className="inline-flex items-center bg-white border border-slate-300 rounded-md">
            <button
              type="button"
              onClick={() => onSelectWeekIndex(Math.max(0, activeWeekIndex - 1))}
              disabled={activeWeekIndex === 0}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-l-md disabled:opacity-35 disabled:pointer-events-none transition-colors"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 px-2.5 border-x border-slate-200">
              <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <select
                aria-label="Select production week"
                value={activeWeekIndex}
                onChange={(e) => onSelectWeekIndex(Number(e.target.value))}
                className="py-1.5 text-xs font-semibold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
              >
                {weeks.map((w, idx) => (
                  <option key={w.id} value={idx}>
                    {w.label} ({w.dateRange})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onSelectWeekIndex(Math.min(weeks.length - 1, activeWeekIndex + 1))}
              disabled={activeWeekIndex === weeks.length - 1}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-r-md disabled:opacity-35 disabled:pointer-events-none transition-colors"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Reference</span>
          </button>
        </div>
      </div>

      <AstraPlanningInsights
        activeWeek={activeWeek}
        references={references}
        materials={materials}
        incomingMaterials={incomingMaterials}
        settings={settings}
      />

      {/* Compact Executive Totals Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 grid grid-cols-2 md:grid-cols-5 gap-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="pt-1 md:pt-0">
          <div className="text-[11px] font-medium text-slate-500">
            {isFiltered ? 'Filtered Planned' : 'Weekly Planned Total'}
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {visibleTotals.weeklyPlanned.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">u</span>
          </div>
        </div>

        <div className="pt-2 md:pt-0 md:pl-4">
          <div className="text-[11px] font-medium text-slate-500">Customer Objective</div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {visibleTotals.weeklyObjective.toLocaleString()}
            </span>
            <span className="text-xs font-mono text-blue-700 tabular-nums">
              ({visibleTotals.coveragePct}%)
            </span>
          </div>
        </div>

        <div className="pt-2 md:pt-0 md:pl-4">
          <div className="text-[11px] font-medium text-slate-500">Actual Output Logged</div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono text-lg font-semibold text-teal-800 tabular-nums">
              {visibleTotals.weeklyActual.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">u</span>
          </div>
        </div>

        <div className="pt-2 md:pt-0 md:pl-4">
          <div className="text-[11px] font-medium text-slate-500">Remaining Unplanned</div>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span
              className={`font-mono text-lg font-semibold tabular-nums ${
                visibleTotals.weeklyRemaining > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {visibleTotals.weeklyRemaining.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">u</span>
          </div>
        </div>

        <div className="pt-2 md:pt-0 md:pl-4 col-span-2 md:col-span-1">
          <div className="text-[11px] font-medium text-slate-500">Plant Shift Load (12 Shifts)</div>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
              {visibleTotals.plantUtilizationPct}%
            </span>
            <span
              className={`text-xs font-medium ${
                visibleTotals.overloadedShifts > 0 ? 'text-red-700' : 'text-teal-700'
              }`}
            >
              {visibleTotals.overloadedShifts > 0
                ? `${visibleTotals.overloadedShifts} overloaded`
                : 'Balanced'}
            </span>
          </div>
        </div>
      </div>

      {/* Filters, Display Mode & View Switcher Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Left: Search & Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[210px] max-w-[300px]">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference, part, family..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-blue-600"
            />
          </div>

          <select
            aria-label="Filter by production line"
            value={lineFilter}
            onChange={(e) => setLineFilter(e.target.value as 'All' | ProductionLine)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="All">All Lines</option>
            {PRODUCTION_LINES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by customer"
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="All">All Customers</option>
            {uniqueCustomers.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | PlanStatus)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-blue-600"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Statuses' : s}
              </option>
            ))}
          </select>

          {isFiltered && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ({filteredEntries.length}/{activeWeek.rows.length})</span>
            </button>
          )}
        </div>

        {/* Right: Planned vs Actual Mode + Table/Timeline Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Planned / Actual / Comparison Segmented Control */}
          <div
            role="group"
            aria-label="Quantity display mode"
            className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md"
          >
            {(
              [
                { id: 'planned', label: 'Planned' },
                { id: 'actual', label: 'Actual' },
                { id: 'comparison', label: 'Plan vs Actual' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDisplayMode(m.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                  displayMode === m.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Table vs Timeline Switcher */}
          <div
            role="group"
            aria-label="Planning board layout view"
            className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-md"
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-[#0B172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                viewMode === 'timeline'
                  ? 'bg-[#0B172A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GanttChart className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Planning Grid / Timeline Container */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* Legend Bar */}
        <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-blue-800">
              <Sun className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
              Shift A · Morning ({settings.shiftACapacity.toLocaleString()} u cap)
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
              <Moon className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
              Shift B · Afternoon/Evening ({settings.shiftBCapacity.toLocaleString()} u cap)
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="hidden sm:inline text-slate-500">
              Showing <strong className="font-mono text-slate-800">{filteredEntries.length}</strong> of{' '}
              <strong className="font-mono text-slate-800">{activeWeek.rows.length}</strong> references
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            {viewMode === 'table'
              ? displayMode === 'actual'
                ? 'Inline editing updates Actual quantities'
                : 'Inline editing updates Planned quantities'
              : 'Click any production block to inspect or rebalance shifts'}
          </div>
        </div>

        {viewMode === 'table' ? (
          /* ======================== TABLE VIEW ======================== */
          <div className="overflow-x-auto max-h-[680px] overflow-y-auto aps-scroll">
            <table className="w-full border-separate border-spacing-0 text-left min-w-[1440px]">
              <thead className="sticky top-0 z-20">
                {/* Row 1: Day Group Headers + Daily Totals */}
                <tr className="bg-[#0B172A] text-white">
                  <th
                    rowSpan={3}
                    className="sticky left-0 z-30 bg-[#0B172A] border-b border-r border-[#1E3251] px-4 py-3 w-[235px] min-w-[235px] align-bottom"
                  >
                    <div className="text-xs font-display font-semibold tracking-wide text-white">
                      Reference
                    </div>
                    <div className="text-[11px] font-normal text-slate-400 mt-0.5">
                      Code · Part · Line / Customer
                    </div>
                  </th>

                  {DAYS.map((d) => {
                    const dayA = plantShiftSummaries[`${d.key}_A` as ShiftSlotKey];
                    const dayB = plantShiftSummaries[`${d.key}_B` as ShiftSlotKey];
                    const dayTotal = dayA.plannedTotal + dayB.plannedTotal;
                    return (
                      <th
                        key={d.key}
                        colSpan={2}
                        className="border-b border-r border-[#1E3251] px-2.5 py-2 text-center"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-display font-semibold text-white">
                          <span>{d.fullLabel}</span>
                          <span className="font-mono text-[11px] font-normal text-slate-300 tabular-nums">
                            {activeWeek.dayDates[d.key]}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] font-mono tabular-nums text-teal-300/90 text-left">
                          Day Total: {dayTotal.toLocaleString()} u
                        </div>
                      </th>
                    );
                  })}

                  <th
                    rowSpan={3}
                    className="border-b border-r border-[#1E3251] px-3 py-3 text-right align-bottom w-[108px] bg-[#0F1F38]"
                  >
                    <div className="text-[11.5px] font-display font-semibold text-white">
                      Weekly Planned
                    </div>
                    <div className="text-[10.5px] font-normal text-slate-400 mt-0.5">
                      {displayMode === 'comparison' ? 'Plan / Act' : 'Units'}
                    </div>
                  </th>
                  <th
                    rowSpan={3}
                    className="border-b border-r border-[#1E3251] px-3 py-3 text-right align-bottom w-[104px] bg-[#0F1F38]"
                  >
                    <div className="text-[11.5px] font-display font-semibold text-white">
                      Customer Objective
                    </div>
                    <div className="text-[10.5px] font-normal text-slate-400 mt-0.5">
                      Firm Target
                    </div>
                  </th>
                  <th
                    rowSpan={3}
                    className="border-b border-r border-[#1E3251] px-3 py-3 text-right align-bottom w-[96px] bg-[#0F1F38]"
                  >
                    <div className="text-[11.5px] font-display font-semibold text-white">
                      Remaining
                    </div>
                    <div className="text-[10.5px] font-normal text-slate-400 mt-0.5">
                      Gap Qty
                    </div>
                  </th>
                  <th
                    rowSpan={3}
                    className="border-b border-[#1E3251] px-3.5 py-3 text-left align-bottom w-[116px] bg-[#0F1F38]"
                  >
                    <div className="text-[11.5px] font-display font-semibold text-white">
                      Status
                    </div>
                    <div className="text-[10.5px] font-normal text-slate-400 mt-0.5">
                      Plan Health
                    </div>
                  </th>
                </tr>

                {/* Row 2: Shift A / Shift B Sub-Headers */}
                <tr className="bg-slate-100 text-[11px] font-semibold">
                  {SHIFT_SLOTS.map(({ slot, shift }) => (
                    <th
                      key={slot}
                      className={`border-b border-r border-slate-200 px-1.5 py-1.5 text-center w-[76px] min-w-[74px] ${
                        shift === 'A'
                          ? 'bg-blue-50/90 text-blue-900'
                          : 'bg-teal-50/90 text-teal-900'
                      }`}
                    >
                      <span className="inline-flex items-center justify-center gap-1">
                        {shift === 'A' ? (
                          <Sun className="w-3 h-3 text-blue-600" aria-hidden="true" />
                        ) : (
                          <Moon className="w-3 h-3 text-teal-600" aria-hidden="true" />
                        )}
                        <span>{shift}</span>
                      </span>
                    </th>
                  ))}
                </tr>

                {/* Row 3: Shift Capacity Indicators Strip */}
                <tr className="bg-white text-[10.5px]">
                  {SHIFT_SLOTS.map(({ slot, shift }) => {
                    const summary = plantShiftSummaries[slot];
                    return (
                      <th
                        key={`${slot}-cap`}
                        className="border-b-2 border-r border-slate-200 px-1.5 py-1.5 font-normal align-middle"
                        title={`Plant Shift ${shift} Load: ${summary.plannedTotal.toLocaleString()} / ${summary.capacity.toLocaleString()} u (${summary.utilizationPct}%)`}
                      >
                        <div className="flex items-center justify-between font-mono tabular-nums mb-1">
                          <span
                            className={`font-semibold ${
                              summary.isOverCapacity
                                ? 'text-red-700'
                                : summary.isNearCapacity
                                  ? 'text-amber-700'
                                  : 'text-slate-700'
                            }`}
                          >
                            {Math.round(summary.utilizationPct)}%
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {(summary.plannedTotal / 1000).toFixed(1)}k
                          </span>
                        </div>
                        <CapacityMeter percent={summary.utilizationPct} shift={shift} compact />
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="text-xs">
                {filteredEntries.map(({ ref, plan, metrics }) => {
                  const isShortage = metrics.status === 'Shortage';
                  return (
                    <tr
                      key={ref.id}
                      className="group hover:bg-slate-50/90 transition-colors"
                    >
                      {/* Sticky Reference Column */}
                      <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 border-b border-r border-slate-200 px-4 py-2 align-middle">
                        <button
                          type="button"
                          onClick={() => setInspectedRefId(ref.id)}
                          className="w-full text-left focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                              {ref.code}
                            </span>
                            <span className="text-[10.5px] text-slate-400 truncate max-w-[110px]">
                              {ref.customer}
                            </span>
                          </div>
                          <div className="text-[11.5px] text-slate-700 truncate max-w-[205px] mt-0.5">
                            {ref.name}
                          </div>
                          <div className="text-[10.5px] text-slate-400 truncate max-w-[205px]">
                            {ref.line}
                          </div>
                        </button>
                      </td>

                      {/* 12 Shift Columns (Mon A .. Sat B) */}
                      {SHIFT_SLOTS.map(({ slot, shift }) => {
                        const cell = plan.shifts[slot] ?? { planned: 0, actual: 0 };
                        const isEditing =
                          editingCell?.referenceId === ref.id && editingCell?.slot === slot;
                        const cellBg = getAllocationCellStyle(cell.planned, shift, isShortage);
                        const variance = cell.actual - cell.planned;
                        const actualRatio =
                          cell.planned > 0 ? Math.min(100, (cell.actual / cell.planned) * 100) : 0;

                        return (
                          <td
                            key={slot}
                            onClick={() => {
                              if (!isEditing) {
                                startEditingCell(
                                  ref.id,
                                  slot,
                                  displayMode === 'actual' ? cell.actual : cell.planned
                                );
                              }
                            }}
                            className={`relative border-b border-r border-slate-200/90 px-1.5 py-2 text-right font-mono tabular-nums cursor-pointer transition-colors align-middle ${cellBg}`}
                          >
                            {isEditing ? (
                              <input
                                type="number"
                                min={0}
                                step={10}
                                autoFocus
                                value={editDraft}
                                onChange={(e) => setEditDraft(e.target.value)}
                                onBlur={commitEditingCell}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitEditingCell();
                                  if (e.key === 'Escape') setEditingCell(null);
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="w-full text-right font-mono text-xs px-1 py-0.5 bg-white text-slate-900 border border-blue-600 rounded-xs focus:outline-none"
                              />
                            ) : displayMode === 'planned' ? (
                              <div className="font-medium">
                                {cell.planned > 0 ? cell.planned.toLocaleString() : '—'}
                              </div>
                            ) : displayMode === 'actual' ? (
                              <div className={cell.actual > 0 ? 'font-medium text-slate-900' : 'text-slate-300'}>
                                {cell.actual > 0 ? cell.actual.toLocaleString() : '—'}
                              </div>
                            ) : (
                              /* Comparison mode: Planned + subtle Actual sub-value & progress bar */
                              <div className="flex flex-col items-end justify-center leading-tight">
                                <span className={cell.planned > 0 ? 'font-semibold text-[11.5px]' : 'text-slate-300'}>
                                  {cell.planned > 0 ? cell.planned.toLocaleString() : '—'}
                                </span>
                                {cell.actual > 0 && (
                                  <span
                                    className={`text-[10px] mt-0.5 ${
                                      variance < 0
                                        ? 'text-amber-700 font-medium'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {cell.actual.toLocaleString()}
                                  </span>
                                )}
                                {cell.planned > 0 && cell.actual > 0 && (
                                  <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-slate-200/60">
                                    <div
                                      className={`h-full ${
                                        shift === 'A' ? 'bg-blue-600' : 'bg-teal-600'
                                      }`}
                                      style={{ width: `${actualRatio}%` }}
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}

                      {/* Weekly Planned */}
                      <td className="border-b border-r border-slate-200 px-3 py-2 text-right font-mono tabular-nums bg-slate-50/40 align-middle">
                        <div className="font-semibold text-slate-900">
                          {metrics.plannedTotal.toLocaleString()}
                        </div>
                        {displayMode !== 'planned' && (
                          <div className="text-[10.5px] text-slate-500">
                            Act: {metrics.actualTotal.toLocaleString()}
                          </div>
                        )}
                      </td>

                      {/* Customer Objective */}
                      <td className="border-b border-r border-slate-200 px-3 py-2 text-right font-mono tabular-nums text-slate-700 bg-slate-50/40 align-middle">
                        <div>{plan.customerObjective.toLocaleString()}</div>
                        <div className="text-[10.5px] text-slate-400">
                          Due {plan.dueDay.charAt(0).toUpperCase() + plan.dueDay.slice(1)}
                        </div>
                      </td>

                      {/* Remaining Quantity */}
                      <td className="border-b border-r border-slate-200 px-3 py-2 text-right font-mono tabular-nums bg-slate-50/40 align-middle">
                        <span
                          className={`font-semibold ${
                            metrics.remaining > 0 ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {metrics.remaining > 0 ? metrics.remaining.toLocaleString() : '0'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="border-b border-slate-200 px-3.5 py-2 bg-slate-50/40 align-middle">
                        <PlanStatusLabel status={metrics.status} />
                      </td>
                    </tr>
                  );
                })}

                {filteredEntries.length === 0 && (
                  <tr>
                    <td colSpan={17} className="py-12 text-center text-sm text-slate-500">
                      No references match the current search or filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>

              {/* Sticky Weekly Production Totals Footer */}
              <tfoot className="sticky bottom-0 z-20">
                <tr className="bg-slate-900 text-white text-xs font-mono tabular-nums">
                  <td className="sticky left-0 z-30 bg-slate-900 border-t-2 border-r border-slate-700 px-4 py-3 font-sans">
                    <div className="font-semibold text-white">
                      {isFiltered ? 'Filtered Shift Totals' : 'Weekly Shift Totals'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {filteredEntries.length} references shown
                    </div>
                  </td>

                  {SHIFT_SLOTS.map(({ slot }) => {
                    const tot = visibleTotals.perSlot[slot];
                    const cap = plantShiftSummaries[slot];
                    return (
                      <td
                        key={`${slot}-tot`}
                        className="border-t-2 border-r border-slate-700 px-1.5 py-2.5 text-right align-middle"
                      >
                        <div
                          className={`font-semibold ${
                            cap.isOverCapacity ? 'text-red-300' : 'text-white'
                          }`}
                        >
                          {displayMode === 'actual'
                            ? tot.actual.toLocaleString()
                            : tot.planned.toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          /{cap.capacity.toLocaleString()}
                        </div>
                      </td>
                    );
                  })}

                  <td className="border-t-2 border-r border-slate-700 px-3 py-2.5 text-right font-semibold text-teal-300">
                    <div>{visibleTotals.weeklyPlanned.toLocaleString()}</div>
                    <div className="text-[10px] text-slate-400">
                      Act: {visibleTotals.weeklyActual.toLocaleString()}
                    </div>
                  </td>
                  <td className="border-t-2 border-r border-slate-700 px-3 py-2.5 text-right font-semibold text-white">
                    {visibleTotals.weeklyObjective.toLocaleString()}
                  </td>
                  <td className="border-t-2 border-r border-slate-700 px-3 py-2.5 text-right font-semibold text-amber-300">
                    {visibleTotals.weeklyRemaining.toLocaleString()}
                  </td>
                  <td className="border-t-2 border-slate-700 px-3.5 py-2.5 font-sans text-xs text-slate-200">
                    {visibleTotals.coveragePct}% planned
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          /* ======================== TIMELINE (GANTT) VIEW ======================== */
          <div className="overflow-x-auto max-h-[680px] overflow-y-auto aps-scroll">
            <div className="min-w-[1320px]">
              {/* Sticky Timeline Header */}
              <div className="sticky top-0 z-20 grid grid-cols-[250px_repeat(12,minmax(78px,1fr))_170px] bg-[#0B172A] text-white border-b border-slate-300">
                <div className="px-4 py-3 border-r border-[#1E3251] flex flex-col justify-end">
                  <div className="text-xs font-display font-semibold">Reference &amp; Line</div>
                  <div className="text-[11px] text-slate-400">Production Gantt Allocation</div>
                </div>

                {SHIFT_SLOTS.map(({ slot, dayShort, shift, day }) => {
                  const summary = plantShiftSummaries[slot];
                  return (
                    <div
                      key={slot}
                      className={`px-2 py-2 border-r border-[#1E3251] flex flex-col justify-between ${
                        shift === 'A' ? 'bg-[#0F213D]' : 'bg-[#0B1B30]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-100">
                          {dayShort} {shift}
                        </span>
                        {shift === 'A' ? (
                          <Sun className="w-3 h-3 text-blue-300" aria-hidden="true" />
                        ) : (
                          <Moon className="w-3 h-3 text-teal-300" aria-hidden="true" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {activeWeek.dayDates[day]}
                      </div>
                      <div className="mt-1.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                          <span
                            className={
                              summary.isOverCapacity
                                ? 'text-red-300 font-semibold'
                                : summary.isNearCapacity
                                  ? 'text-amber-300'
                                  : 'text-slate-300'
                            }
                          >
                            {Math.round(summary.utilizationPct)}%
                          </span>
                          <span className="text-slate-400">
                            {(summary.plannedTotal / 1000).toFixed(1)}k
                          </span>
                        </div>
                        <div className="w-full h-1 bg-slate-700 rounded-xs overflow-hidden">
                          <div
                            className={`h-full ${
                              summary.isOverCapacity
                                ? 'bg-red-500'
                                : shift === 'A'
                                  ? 'bg-blue-400'
                                  : 'bg-teal-400'
                            }`}
                            style={{ width: `${Math.min(100, summary.utilizationPct)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="px-3.5 py-3 flex flex-col justify-end bg-[#0F1F38]">
                  <div className="text-xs font-display font-semibold">Objective &amp; Status</div>
                  <div className="text-[11px] text-slate-400">Planned / Target</div>
                </div>
              </div>

              {/* Timeline Rows */}
              <div className="divide-y divide-slate-200">
                {filteredEntries.map(({ ref, plan, metrics }) => {
                  // Group contiguous active shift allocations into horizontal Gantt segments
                  const segments: Array<{
                    startIdx: number;
                    span: number;
                    planned: number;
                    actual: number;
                    dominantShift: 'A' | 'B';
                  }> = [];

                  let cursor = 0;
                  while (cursor < SHIFT_SLOTS.length) {
                    const slotInfo = SHIFT_SLOTS[cursor];
                    const val = plan.shifts[slotInfo.slot];
                    if (val && val.planned > 0) {
                      const startIdx = cursor;
                      let plannedSum = 0;
                      let actualSum = 0;
                      let shiftACount = 0;
                      let shiftBCount = 0;
                      while (
                        cursor < SHIFT_SLOTS.length &&
                        (plan.shifts[SHIFT_SLOTS[cursor].slot]?.planned ?? 0) > 0
                      ) {
                        const c = plan.shifts[SHIFT_SLOTS[cursor].slot];
                        plannedSum += c.planned;
                        actualSum += c.actual;
                        if (SHIFT_SLOTS[cursor].shift === 'A') shiftACount += 1;
                        else shiftBCount += 1;
                        cursor += 1;
                      }
                      segments.push({
                        startIdx,
                        span: cursor - startIdx,
                        planned: plannedSum,
                        actual: actualSum,
                        dominantShift: shiftACount >= shiftBCount ? 'A' : 'B',
                      });
                    } else {
                      cursor += 1;
                    }
                  }

                  return (
                    <div
                      key={ref.id}
                      onClick={() => setInspectedRefId(ref.id)}
                      className="grid grid-cols-[250px_repeat(12,minmax(78px,1fr))_170px] hover:bg-slate-50/90 cursor-pointer transition-colors"
                    >
                      {/* Reference Label */}
                      <div className="px-4 py-2.5 border-r border-slate-200 flex flex-col justify-center">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900">
                            {ref.code}
                          </span>
                          <span className="text-[10.5px] text-slate-400 truncate max-w-[115px]">
                            {ref.customer}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-slate-700 truncate">{ref.name}</div>
                        <div className="text-[10.5px] text-slate-400 truncate">{ref.line}</div>
                      </div>

                      {/* 12-Slot Timeline Track */}
                      <div className="col-span-12 relative grid grid-cols-12 items-center py-2">
                        {/* Subtle Vertical Gridlines */}
                        {SHIFT_SLOTS.map(({ slot, shift }) => (
                          <div
                            key={slot}
                            className={`h-full border-r border-slate-100 ${
                              shift === 'B' ? 'border-r-slate-200/80 bg-slate-50/35' : ''
                            }`}
                          />
                        ))}

                        {/* Overlaid Production Run Bars */}
                        <div className="absolute inset-0 grid grid-cols-12 items-center px-0.5 pointer-events-none">
                          {segments.map((seg) => {
                            const actPct =
                              seg.planned > 0
                                ? Math.min(100, Math.round((seg.actual / seg.planned) * 100))
                                : 0;
                            const isRisk = metrics.status === 'Shortage';
                            const barStyle = isRisk
                              ? 'bg-amber-50 border-amber-400 text-amber-950'
                              : seg.dominantShift === 'A'
                                ? 'bg-blue-600 border-blue-700 text-white'
                                : 'bg-teal-600 border-teal-700 text-white';

                            return (
                              <div
                                key={`${ref.id}-${seg.startIdx}`}
                                style={{
                                  gridColumn: `${seg.startIdx + 1} / span ${seg.span}`,
                                }}
                                className="px-1 pointer-events-auto"
                              >
                                <div
                                  className={`relative h-9 rounded-sm border px-2.5 flex items-center justify-between gap-1.5 overflow-hidden shadow-2xs ${barStyle}`}
                                >
                                  {/* Actual progress fill overlay */}
                                  {seg.actual > 0 && !isRisk && (
                                    <div
                                      className="absolute inset-y-0 left-0 bg-black/15 pointer-events-none"
                                      style={{ width: `${actPct}%` }}
                                    />
                                  )}
                                  <div className="relative z-10 flex items-center gap-1.5 min-w-0">
                                    {isRisk && (
                                      <AlertTriangle
                                        className="w-3.5 h-3.5 text-amber-700 shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="font-mono text-[11px] font-semibold tabular-nums truncate">
                                      {seg.planned.toLocaleString()} u
                                    </span>
                                  </div>
                                  {seg.span >= 2 && (
                                    <span
                                      className={`relative z-10 font-mono text-[10px] tabular-nums whitespace-nowrap ${
                                        isRisk ? 'text-amber-800' : 'text-white/85'
                                      }`}
                                    >
                                      {seg.actual > 0 ? `Act ${seg.actual.toLocaleString()}` : `${seg.span} shifts`}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Summary Column */}
                      <div className="px-3.5 py-2.5 border-l border-slate-200 bg-slate-50/40 flex flex-col justify-center gap-1">
                        <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                          <span className="font-semibold text-slate-900">
                            {metrics.plannedTotal.toLocaleString()}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            / {plan.customerObjective.toLocaleString()}
                          </span>
                        </div>
                        <PlanStatusLabel status={metrics.status} />
                      </div>
                    </div>
                  );
                })}

                {filteredEntries.length === 0 && (
                  <div className="py-12 text-center text-sm text-slate-500">
                    No references match the current search or filter criteria.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reference Allocation Inspector Slide-Over */}
      {inspectedEntry && (
        <ReferenceInspectorDrawer
          reference={inspectedEntry.ref}
          plan={inspectedEntry.plan}
          dayDates={activeWeek.dayDates}
          materials={materials}
          onClose={() => {
            setInspectedRefId(null);
            onClearInitialInspect?.();
          }}
          onUpdateCell={(refId, slot, field, value) =>
            onUpdateCell(activeWeek.id, refId, slot, field, value)
          }
          onUpdateObjective={(refId, obj) => onUpdateObjective(activeWeek.id, refId, obj)}
          onAutoBalanceGap={(refId) => onAutoBalanceGap(activeWeek.id, refId)}
        />
      )}

      {/* Add Reference Modal */}
      {showAddModal && (
        <AddReferenceModal
          existingCodes={references.map((r) => r.code)}
          settings={settings}
          onClose={() => setShowAddModal(false)}
          onAdd={onAddReference}
        />
      )}
    </div>
  );
}
