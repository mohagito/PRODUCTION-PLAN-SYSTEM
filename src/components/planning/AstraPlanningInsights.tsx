import React, { useMemo, useState } from 'react';
import { AlertTriangle, BrainCircuit, CheckCircle2, ChevronDown, ChevronUp, Loader2, Sparkles } from 'lucide-react';
import type { IncomingMaterialDelivery, MaterialItem, PlantSettings, ReferenceItem, WeekSchedule } from '../../types/aps';
import { calculateRowMetrics, calculateShiftSummaries, getMaterialStatus, SHIFT_SLOTS } from '../../domain/planningEngine';

type Finding = { severity: 'info' | 'warning' | 'critical'; title: string; detail: string; referenceCodes?: string[] };
type Recommendation = { priority: 'high' | 'medium' | 'low'; title: string; reason: string; expectedImpact: string; suggestedChanges?: string[] };
type Analysis = { executiveSummary: string; riskLevel: 'low' | 'medium' | 'high' | 'critical'; findings: Finding[]; recommendations: Recommendation[]; dataGaps: string[] };

interface Props {
  activeWeek: WeekSchedule;
  references: ReferenceItem[];
  materials: MaterialItem[];
  incomingMaterials: IncomingMaterialDelivery[];
  settings: PlantSettings;
}

const severityClass: Record<string, string> = {
  critical: 'border-red-200 bg-red-50 text-red-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
};

export function AstraPlanningInsights({ activeWeek, references, materials, incomingMaterials, settings }: Props) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const context = useMemo(() => {
    const refMap = new Map(references.map((ref) => [ref.id, ref]));
    const rows = activeWeek.rows.map((row) => {
      const ref = refMap.get(row.referenceId);
      const metrics = calculateRowMetrics(row);
      return {
        reference: ref ? { code: ref.code, name: ref.name, customer: ref.customer, line: ref.line, priority: row.priority, dueDay: row.dueDay, bom: ref.bom } : { id: row.referenceId },
        objective: row.customerObjective,
        planned: metrics.plannedTotal,
        actual: metrics.actualTotal,
        remaining: metrics.remaining,
        status: metrics.status,
        materialCoveragePct: row.materialCoveragePct,
        shifts: row.shifts,
      };
    });
    const shiftSummaries = calculateShiftSummaries(activeWeek.rows, settings);
    return {
      week: { id: activeWeek.id, label: activeWeek.label, dateRange: activeWeek.dateRange, status: activeWeek.status, dayDates: activeWeek.dayDates },
      operatingDays: settings.operatingDays,
      shifts: {
        shiftA: { label: settings.shiftALabel, hours: settings.shiftAHours, capacityPerShift: settings.shiftACapacity },
        shiftB: { label: settings.shiftBLabel, hours: settings.shiftBHours, capacityPerShift: settings.shiftBCapacity },
        saturdayShiftBCapacity: settings.saturdayShiftBCapacity,
      },
      plant: { name: settings.plantName, overCapacityThresholdPct: settings.overCapacityThresholdPct },
      totals: {
        objective: rows.reduce((sum, row) => sum + row.objective, 0),
        planned: rows.reduce((sum, row) => sum + row.planned, 0),
        actual: rows.reduce((sum, row) => sum + row.actual, 0),
        remaining: rows.reduce((sum, row) => sum + row.remaining, 0),
      },
      shiftSummaries: SHIFT_SLOTS.map(({ slot, label }) => ({ ...shiftSummaries[slot], slot, label })),
      references: rows,
      materials: materials.map((m) => ({
        code: m.code, name: m.name, category: m.category, unit: m.unit,
        onHand: m.onHand, reservedWeekly: m.reservedWeekly, safetyStock: m.safetyStock,
        netAvailable: m.onHand - m.reservedWeekly, status: getMaterialStatus(m),
        nextDeliveryDate: m.nextDeliveryDate, nextDeliveryQty: m.nextDeliveryQty,
      })),
      incomingDeliveries: incomingMaterials.map((d) => ({
        poNumber: d.poNumber, materialCode: d.materialCode, materialName: d.materialName,
        quantity: d.quantity, expectedDay: d.expectedDay, expectedShift: d.expectedShift,
        status: d.status, impactedReferences: d.impactedReferences,
      })),
      calculationPolicy: 'All quantities, row statuses and shift capacity summaries above are calculated by the application deterministic engine. Do not recalculate or contradict them without explicitly identifying a data inconsistency.',
    };
  }, [activeWeek, references, materials, incomingMaterials, settings]);

  const runAnalysis = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/planning/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context }),
      });
      const data = await response.json();
      if (!response.ok || !data.connected) throw new Error(data.error || 'Astra planning analysis is unavailable.');
      setAnalysis(data.analysis as Analysis);
      setExpanded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze this production plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center shrink-0"><BrainCircuit className="w-5 h-5" /></div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">Astra Planning Intelligence</h2>
            <p className="text-xs text-slate-500 mt-0.5">Analyze this week's plan, detect risks and suggest improvements. Nothing changes until you approve it.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {analysis && <button type="button" onClick={() => setExpanded((v) => !v)} className="p-2 text-slate-500 hover:bg-slate-50 rounded-md" aria-label={expanded ? 'Collapse analysis' : 'Expand analysis'}>{expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</button>}
          <button type="button" onClick={runAnalysis} disabled={loading} className="inline-flex items-center gap-2 rounded-md bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white px-3.5 py-2 text-xs font-semibold transition-colors">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Analyzing plan…' : analysis ? 'Analyze again' : 'Analyze with Astra'}
          </button>
        </div>
      </div>
      {error && <div role="alert" className="mx-4 mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</div>}
      {analysis && expanded && (
        <div className="border-t border-slate-200 p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Risk level</span>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${analysis.riskLevel === 'critical' || analysis.riskLevel === 'high' ? 'bg-red-100 text-red-800' : analysis.riskLevel === 'medium' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{analysis.riskLevel}</span>
            <span className="text-[11px] text-slate-400">· {activeWeek.label} · GPT-6.3 Astra</span>
          </div>
          <p className="text-sm leading-6 text-slate-700">{analysis.executiveSummary}</p>

          {analysis.findings?.length > 0 && <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-900">Findings</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {analysis.findings.map((finding, index) => <div key={index} className={`rounded-lg border p-3 ${severityClass[finding.severity] || severityClass.info}`}>
                <div className="flex items-center gap-2 text-xs font-semibold"><AlertTriangle className="w-3.5 h-3.5" />{finding.title}</div>
                <p className="text-xs leading-5 mt-1">{finding.detail}</p>
                {!!finding.referenceCodes?.length && <p className="text-[11px] mt-1 opacity-80">References: {finding.referenceCodes.join(', ')}</p>}
              </div>)}
            </div>
          </div>}

          {analysis.recommendations?.length > 0 && <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-900">Recommended improvements</h3>
            {analysis.recommendations.map((item, index) => <div key={index} className="rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2"><span className={`text-[10px] font-bold uppercase rounded px-2 py-1 ${item.priority === 'high' ? 'bg-red-50 text-red-700' : item.priority === 'medium' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{item.priority} priority</span><h4 className="text-xs font-semibold text-slate-900">{item.title}</h4></div>
              <p className="text-xs text-slate-600 mt-2">{item.reason}</p>
              <p className="text-xs text-slate-700 mt-1"><strong>Expected impact:</strong> {item.expectedImpact}</p>
              {!!item.suggestedChanges?.length && <ul className="mt-2 list-disc pl-5 space-y-1 text-xs text-slate-600">{item.suggestedChanges.map((change, i) => <li key={i}>{change}</li>)}</ul>}
            </div>)}
          </div>}

          {!!analysis.dataGaps?.length && <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-2"><InfoIcon /> Data gaps to resolve</h3>
            <ul className="mt-2 list-disc pl-5 text-xs text-slate-600 space-y-1">{analysis.dataGaps.map((gap, index) => <li key={index}>{gap}</li>)}</ul>
          </div>}
          <div className="flex items-center gap-2 text-[11px] text-slate-500"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Recommendations are advisory. Your production plan has not been modified.</div>
        </div>
      )}
      {!analysis && !error && <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Astra will analyze the selected week only when you request it. This avoids unnecessary API calls and costs.</div>}
    </section>
  );
}

function InfoIcon() {
  return <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />;
}
