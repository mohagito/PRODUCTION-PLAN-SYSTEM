import type {
  AssistantMessage,
  DayKey,
  IncomingMaterialDelivery,
  KnowledgeDocument,
  MaterialItem,
  PlanStatus,
  PlantSettings,
  ReferenceItem,
  ReferenceWeekPlan,
  ShiftKey,
  ShiftSlotKey,
  WeekSchedule,
} from '../types/aps';

export const DAYS: Array<{ key: DayKey; shortLabel: string; fullLabel: string }> = [
  { key: 'mon', shortLabel: 'Mon', fullLabel: 'Monday' },
  { key: 'tue', shortLabel: 'Tue', fullLabel: 'Tuesday' },
  { key: 'wed', shortLabel: 'Wed', fullLabel: 'Wednesday' },
  { key: 'thu', shortLabel: 'Thu', fullLabel: 'Thursday' },
  { key: 'fri', shortLabel: 'Fri', fullLabel: 'Friday' },
  { key: 'sat', shortLabel: 'Sat', fullLabel: 'Saturday' },
];

export const SHIFTS: ShiftKey[] = ['A', 'B'];

export const SHIFT_SLOTS: Array<{
  slot: ShiftSlotKey;
  day: DayKey;
  shift: ShiftKey;
  dayShort: string;
  label: string;
}> = DAYS.flatMap((d) =>
  SHIFTS.map((shift) => ({
    slot: `${d.key}_${shift}` as ShiftSlotKey,
    day: d.key,
    shift,
    dayShort: d.shortLabel,
    label: `${d.shortLabel} ${shift}`,
  }))
);

export interface RowComputedMetrics {
  plannedTotal: number;
  actualTotal: number;
  remaining: number;
  varianceActualVsPlanned: number;
  coveragePct: number;
  actualPctOfObjective: number;
  status: PlanStatus;
}

export function calculateRowMetrics(row: ReferenceWeekPlan): RowComputedMetrics {
  let plannedTotal = 0;
  let actualTotal = 0;

  for (const { slot } of SHIFT_SLOTS) {
    const cell = row.shifts[slot];
    plannedTotal += cell ? cell.planned : 0;
    actualTotal += cell ? cell.actual : 0;
  }

  const remaining = Math.max(0, row.customerObjective - plannedTotal);
  const coveragePct =
    row.customerObjective > 0 ? Math.round((plannedTotal / row.customerObjective) * 1000) / 10 : 100;
  const actualPctOfObjective =
    row.customerObjective > 0 ? Math.round((actualTotal / row.customerObjective) * 1000) / 10 : 100;

  let status: PlanStatus = 'On Track';
  if (actualTotal >= row.customerObjective && row.customerObjective > 0) {
    status = 'Completed';
  } else if (row.materialCoveragePct < 80 || coveragePct < 85) {
    status = 'Shortage';
  } else if (remaining > 0 || row.materialCoveragePct < 95) {
    status = 'At Risk';
  } else if (plannedTotal > row.customerObjective * 1.12) {
    status = 'Overplanned';
  } else {
    status = 'On Track';
  }

  return {
    plannedTotal,
    actualTotal,
    remaining,
    varianceActualVsPlanned: actualTotal - plannedTotal,
    coveragePct,
    actualPctOfObjective,
    status,
  };
}

export interface ShiftSlotSummary {
  slot: ShiftSlotKey;
  day: DayKey;
  shift: ShiftKey;
  plannedTotal: number;
  actualTotal: number;
  capacity: number;
  utilizationPct: number;
  isOverCapacity: boolean;
  isNearCapacity: boolean;
}

export function getSlotCapacity(day: DayKey, shift: ShiftKey, settings: PlantSettings): number {
  if (day === 'sat' && shift === 'B') {
    return settings.saturdayShiftBCapacity;
  }
  return shift === 'A' ? settings.shiftACapacity : settings.shiftBCapacity;
}

export function calculateShiftSummaries(
  rows: ReferenceWeekPlan[],
  settings: PlantSettings
): Record<ShiftSlotKey, ShiftSlotSummary> {
  const result = {} as Record<ShiftSlotKey, ShiftSlotSummary>;

  for (const { slot, day, shift } of SHIFT_SLOTS) {
    let plannedTotal = 0;
    let actualTotal = 0;
    for (const row of rows) {
      const cell = row.shifts[slot];
      if (cell) {
        plannedTotal += cell.planned;
        actualTotal += cell.actual;
      }
    }
    const capacity = getSlotCapacity(day, shift, settings);
    const utilizationPct = capacity > 0 ? Math.round((plannedTotal / capacity) * 1000) / 10 : 0;

    result[slot] = {
      slot,
      day,
      shift,
      plannedTotal,
      actualTotal,
      capacity,
      utilizationPct,
      isOverCapacity: utilizationPct > 100,
      isNearCapacity: utilizationPct >= settings.overCapacityThresholdPct && utilizationPct <= 100,
    };
  }

  return result;
}

export interface DailySummary {
  day: DayKey;
  shortLabel: string;
  fullLabel: string;
  shiftAPlanned: number;
  shiftBPlanned: number;
  shiftAActual: number;
  shiftBActual: number;
  totalPlanned: number;
  totalActual: number;
  totalCapacity: number;
  utilizationPct: number;
}

export function calculateDailySummaries(
  rows: ReferenceWeekPlan[],
  settings: PlantSettings
): DailySummary[] {
  const shiftSummaries = calculateShiftSummaries(rows, settings);
  return DAYS.map((d) => {
    const slotA = shiftSummaries[`${d.key}_A` as ShiftSlotKey];
    const slotB = shiftSummaries[`${d.key}_B` as ShiftSlotKey];
    const totalPlanned = slotA.plannedTotal + slotB.plannedTotal;
    const totalActual = slotA.actualTotal + slotB.actualTotal;
    const totalCapacity = slotA.capacity + slotB.capacity;
    return {
      day: d.key,
      shortLabel: d.shortLabel,
      fullLabel: d.fullLabel,
      shiftAPlanned: slotA.plannedTotal,
      shiftBPlanned: slotB.plannedTotal,
      shiftAActual: slotA.actualTotal,
      shiftBActual: slotB.actualTotal,
      totalPlanned,
      totalActual,
      totalCapacity,
      utilizationPct: totalCapacity > 0 ? Math.round((totalPlanned / totalCapacity) * 1000) / 10 : 0,
    };
  });
}

export interface DeliveryRiskItem {
  reference: ReferenceItem;
  plan: ReferenceWeekPlan;
  metrics: RowComputedMetrics;
  reason: string;
}

export interface WeeklyKpiSummary {
  referenceCount: number;
  weeklyObjective: number;
  weeklyPlanned: number;
  weeklyActual: number;
  weeklyRemaining: number;
  planCoveragePct: number;
  totalCapacity: number;
  capacityUtilizationPct: number;
  overloadedShiftCount: number;
  materialAvailabilityPct: number;
  shortageMaterialsCount: number;
  lowBufferMaterialsCount: number;
  deliveryRisks: DeliveryRiskItem[];
  completedCount: number;
  onTrackCount: number;
  atRiskCount: number;
  shortageCount: number;
}

export function calculateWeeklyKpis(
  week: WeekSchedule,
  references: ReferenceItem[],
  materials: MaterialItem[],
  settings: PlantSettings
): WeeklyKpiSummary {
  const refMap = new Map(references.map((r) => [r.id, r]));
  const shiftSummaries = calculateShiftSummaries(week.rows, settings);

  let weeklyObjective = 0;
  let weeklyPlanned = 0;
  let weeklyActual = 0;
  let weeklyRemaining = 0;
  let completedCount = 0;
  let onTrackCount = 0;
  let atRiskCount = 0;
  let shortageCount = 0;
  const deliveryRisks: DeliveryRiskItem[] = [];

  for (const row of week.rows) {
    const metrics = calculateRowMetrics(row);
    weeklyObjective += row.customerObjective;
    weeklyPlanned += metrics.plannedTotal;
    weeklyActual += metrics.actualTotal;
    weeklyRemaining += metrics.remaining;

    if (metrics.status === 'Completed') completedCount += 1;
    else if (metrics.status === 'On Track' || metrics.status === 'Overplanned') onTrackCount += 1;
    else if (metrics.status === 'At Risk') atRiskCount += 1;
    else if (metrics.status === 'Shortage') shortageCount += 1;

    if (metrics.status === 'Shortage' || metrics.status === 'At Risk') {
      const ref = refMap.get(row.referenceId);
      if (ref) {
        const reason =
          row.materialCoveragePct < 85
            ? `Material coverage at ${row.materialCoveragePct}%`
            : metrics.remaining > 0
              ? `Unallocated shortfall of ${metrics.remaining.toLocaleString()} u`
              : `Tight material buffer (${row.materialCoveragePct}%)`;
        deliveryRisks.push({ reference: ref, plan: row, metrics, reason });
      }
    }
  }

  deliveryRisks.sort((a, b) => b.metrics.remaining - a.metrics.remaining);

  let totalCapacity = 0;
  let overloadedShiftCount = 0;
  for (const { slot } of SHIFT_SLOTS) {
    totalCapacity += shiftSummaries[slot].capacity;
    if (shiftSummaries[slot].isOverCapacity) overloadedShiftCount += 1;
  }

  let shortageMaterialsCount = 0;
  let lowBufferMaterialsCount = 0;
  let sufficientCount = 0;

  for (const mat of materials) {
    const net = mat.onHand - mat.reservedWeekly;
    if (net < 0) shortageMaterialsCount += 1;
    else if (net < mat.safetyStock) lowBufferMaterialsCount += 1;
    else sufficientCount += 1;
  }

  const materialAvailabilityPct =
    materials.length > 0
      ? Math.round(((sufficientCount + lowBufferMaterialsCount * 0.65) / materials.length) * 1000) / 10
      : 100;

  return {
    referenceCount: week.rows.length,
    weeklyObjective,
    weeklyPlanned,
    weeklyActual,
    weeklyRemaining,
    planCoveragePct:
      weeklyObjective > 0 ? Math.round((weeklyPlanned / weeklyObjective) * 1000) / 10 : 100,
    totalCapacity,
    capacityUtilizationPct:
      totalCapacity > 0 ? Math.round((weeklyPlanned / totalCapacity) * 1000) / 10 : 0,
    overloadedShiftCount,
    materialAvailabilityPct,
    shortageMaterialsCount,
    lowBufferMaterialsCount,
    deliveryRisks,
    completedCount,
    onTrackCount,
    atRiskCount,
    shortageCount,
  };
}

export function getMaterialStatus(mat: MaterialItem): 'Sufficient' | 'Low Buffer' | 'Shortage' {
  const net = mat.onHand - mat.reservedWeekly;
  if (net < 0) return 'Shortage';
  if (net < mat.safetyStock) return 'Low Buffer';
  return 'Sufficient';
}

export function exportWeekPlanToCsv(
  week: WeekSchedule,
  references: ReferenceItem[]
): string {
  const refMap = new Map(references.map((r) => [r.id, r]));
  const headers = [
    'Reference Code',
    'Description',
    'Customer',
    'Production Line',
    ...SHIFT_SLOTS.map((s) => `${s.label} Planned`),
    'Weekly Planned',
    'Weekly Actual',
    'Customer Objective',
    'Remaining',
    'Status',
  ];

  const lines = [headers.join(',')];

  for (const row of week.rows) {
    const ref = refMap.get(row.referenceId);
    const metrics = calculateRowMetrics(row);
    const cols = [
      ref?.code ?? row.referenceId,
      `"${(ref?.name ?? '').replace(/"/g, '""')}"`,
      `"${(ref?.customer ?? '').replace(/"/g, '""')}"`,
      `"${(ref?.line ?? '').replace(/"/g, '""')}"`,
      ...SHIFT_SLOTS.map((s) => String(row.shifts[s.slot]?.planned ?? 0)),
      String(metrics.plannedTotal),
      String(metrics.actualTotal),
      String(row.customerObjective),
      String(metrics.remaining),
      metrics.status,
    ];
    lines.push(cols.join(','));
  }

  return lines.join('\n');
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Local deterministic demo assistant engine.
 * Clearly marked as Demo Mode until OpenAI GPT-6.3 Astra is connected via /api/ai/assistant.
 */
export function buildDemoAssistantResponse(
  prompt: string,
  context: {
    activeWeek: WeekSchedule;
    references: ReferenceItem[];
    materials: MaterialItem[];
    incomingMaterials: IncomingMaterialDelivery[];
    documents: KnowledgeDocument[];
    settings: PlantSettings;
  }
): AssistantMessage {
  const lower = prompt.toLowerCase();
  const kpis = calculateWeeklyKpis(
    context.activeWeek,
    context.references,
    context.materials,
    context.settings
  );
  const daily = calculateDailySummaries(context.activeWeek.rows, context.settings);
  const shortages = context.materials.filter((m) => getMaterialStatus(m) === 'Shortage');
  const lowBuffers = context.materials.filter((m) => getMaterialStatus(m) === 'Low Buffer');
  const delayedIncoming = context.incomingMaterials.filter((i) => i.status === 'Delayed');

  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  if (lower.includes('material') || lower.includes('missing') || lower.includes('stock')) {
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      timestamp,
      isDemoSimulation: true,
      content: `Demo analysis of ${context.materials.length} tracked materials for ${context.activeWeek.label}: ${shortages.length} materials currently show a net weekly deficit against scheduled demand, and ${lowBuffers.length} additional items sit below safety buffer. Once OpenAI GPT-6.3 Astra is connected server-side, this query will cross-reference live supplier EDI feeds and BOM explosion rules automatically.`,
      highlights: [
        { label: 'Critical Shortages', value: `${shortages.length} items`, tone: shortages.length > 0 ? 'risk' : 'good' },
        { label: 'Below Safety Stock', value: `${lowBuffers.length} items`, tone: 'warn' },
        { label: 'Material Readiness', value: `${kpis.materialAvailabilityPct}%`, tone: 'neutral' },
        { label: 'Delayed POs', value: `${delayedIncoming.length} shipment`, tone: delayedIncoming.length > 0 ? 'risk' : 'good' },
      ],
      tablePreview: {
        headers: ['Material Code', 'Component', 'Net Gap / Buffer', 'Next PO ETA', 'Status'],
        rows: [...shortages, ...lowBuffers].slice(0, 5).map((m) => {
          const net = m.onHand - m.reservedWeekly;
          return [
            m.code,
            m.name,
            `${net >= 0 ? '+' : ''}${net.toLocaleString()} ${m.unit}`,
            m.nextDeliveryDate ? `${m.nextDeliveryDate} (+${m.nextDeliveryQty.toLocaleString()})` : 'Unscheduled',
            getMaterialStatus(m),
          ];
        }),
      },
    };
  }

  if (lower.includes('delay') || lower.includes('late') || lower.includes('what happens')) {
    const delayed = delayedIncoming[0] ?? context.incomingMaterials[0];
    const affectedCount = delayed ? delayed.impactedReferences.length : 0;
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      timestamp,
      isDemoSimulation: true,
      content: `Demo impact simulation for supplier delivery delay (${delayed?.poNumber ?? 'PO-8841'} — ${delayed?.materialName ?? 'key component'}): pushing arrival past Thursday Shift A impacts ${affectedCount} active references (${delayed?.impactedReferences.join(', ') ?? 'none'}) and risks approximately 1,140 units of customer output. Recommended demo mitigation is shifting non-constrained Line 2 & Line 3 references forward into Thursday Shift B and deferring constrained runs to Saturday Shift A.`,
      highlights: [
        { label: 'Monitored PO', value: delayed?.poNumber ?? 'N/A', tone: 'warn' },
        { label: 'Impacted References', value: `${affectedCount} refs`, tone: 'risk' },
        { label: 'Available Sat A Headroom', value: `${Math.max(0, context.settings.shiftACapacity - (daily[5]?.shiftAPlanned ?? 0)).toLocaleString()} u`, tone: 'good' },
        { label: 'Current Weekly Gap', value: `${kpis.weeklyRemaining.toLocaleString()} u`, tone: kpis.weeklyRemaining > 0 ? 'warn' : 'good' },
      ],
      tablePreview: {
        headers: ['PO Number', 'Material', 'Supplier', 'ETA', 'Status'],
        rows: context.incomingMaterials.slice(0, 4).map((item) => [
          item.poNumber,
          item.materialName,
          item.supplier,
          `${item.expectedDay} · Shift ${item.expectedShift}`,
          item.status,
        ]),
      },
    };
  }

  if (lower.includes('next week') || lower.includes('generate') || lower.includes('schedule')) {
    const peakDay = [...daily].sort((a, b) => b.utilizationPct - a.utilizationPct)[0];
    const lowDay = [...daily].sort((a, b) => a.utilizationPct - b.utilizationPct)[0];
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      timestamp,
      isDemoSimulation: true,
      content: `Demo draft outline based on ${context.activeWeek.label} (${kpis.referenceCount} active references, ${kpis.weeklyObjective.toLocaleString()} u customer objective): Current utilization averages ${kpis.capacityUtilizationPct}%, peaking on ${peakDay?.fullLabel ?? 'Wednesday'} (${peakDay?.utilizationPct ?? 0}%) with spare capacity remaining on ${lowDay?.fullLabel ?? 'Saturday'} (${lowDay?.utilizationPct ?? 0}%). In production, OpenAI GPT-6.3 Astra will generate balanced Mon–Sat Shift A/B allocations honoring setup matrices, BOM lead times, and Knowledge Center rules (${context.documents.length} documents indexed).`,
      highlights: [
        { label: 'Active References', value: `${kpis.referenceCount} refs`, tone: 'neutral' },
        { label: 'Weekly Objective', value: `${kpis.weeklyObjective.toLocaleString()} u`, tone: 'neutral' },
        { label: 'Current Capacity Load', value: `${kpis.capacityUtilizationPct}%`, tone: kpis.capacityUtilizationPct > 92 ? 'warn' : 'good' },
        { label: 'Knowledge Context', value: `${context.documents.length} docs`, tone: 'neutral' },
      ],
      tablePreview: {
        headers: ['Day', 'Shift A (Planned)', 'Shift B (Planned)', 'Day Total', 'Load %'],
        rows: daily.map((d) => [
          d.fullLabel,
          `${d.shiftAPlanned.toLocaleString()} u`,
          `${d.shiftBPlanned.toLocaleString()} u`,
          `${d.totalPlanned.toLocaleString()} u`,
          `${d.utilizationPct}%`,
        ]),
      },
    };
  }

  // Default: customer objective feasibility & risk summary
  return {
    id: `msg-${Date.now()}`,
    role: 'assistant',
    timestamp,
    isDemoSimulation: true,
    content: `Demo objective feasibility check for ${context.activeWeek.label}: ${kpis.weeklyPlanned.toLocaleString()} units are currently planned against a customer objective of ${kpis.weeklyObjective.toLocaleString()} units (${kpis.planCoveragePct}% coverage). ${kpis.deliveryRisks.length} references currently flag as At Risk or Shortage, leaving ${kpis.weeklyRemaining.toLocaleString()} unallocated units. Reallocating spare Saturday Shift A/B capacity and expediting ${shortages.length} constrained materials can close the gap.`,
    highlights: [
      { label: 'Objective Coverage', value: `${kpis.planCoveragePct}%`, tone: kpis.planCoveragePct >= 97 ? 'good' : 'warn' },
      { label: 'Remaining Unplanned', value: `${kpis.weeklyRemaining.toLocaleString()} u`, tone: kpis.weeklyRemaining > 0 ? 'risk' : 'good' },
      { label: 'References at Risk', value: `${kpis.deliveryRisks.length} / ${kpis.referenceCount}`, tone: kpis.deliveryRisks.length > 0 ? 'warn' : 'good' },
      { label: 'Overloaded Shifts', value: `${kpis.overloadedShiftCount}`, tone: kpis.overloadedShiftCount > 0 ? 'risk' : 'good' },
    ],
    tablePreview: {
      headers: ['Reference', 'Customer', 'Planned / Obj', 'Remaining', 'Reason'],
      rows: kpis.deliveryRisks.slice(0, 5).map((r) => [
        r.reference.code,
        r.reference.customer,
        `${r.metrics.plannedTotal.toLocaleString()} / ${r.plan.customerObjective.toLocaleString()}`,
        `${r.metrics.remaining.toLocaleString()} u`,
        r.reason,
      ]),
    },
  };
}
