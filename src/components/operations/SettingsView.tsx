import React, { useEffect, useState } from 'react';
import { Check, Cpu, Database, RotateCcw, ShieldCheck } from 'lucide-react';
import type { PlantSettings, ServerIntegrationStatus } from '../../types/aps';
import { fetchServerIntegrationStatus } from '../../services/apsStore';
import { PageHeader, SemanticStatusLabel } from '../ui/IndustrialPrimitives';

interface SettingsViewProps {
  settings: PlantSettings;
  onUpdateSettings: (next: PlantSettings) => void;
  onResetDemoData: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetDemoData,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<PlantSettings>(settings);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [integrationStatus, setIntegrationStatus] = useState<ServerIntegrationStatus | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    void fetchServerIntegrationStatus().then((status) => {
      if (status) setIntegrationStatus(status);
    });
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(draft);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      <PageHeader
        title="Plant & Integration Settings"
        subtitle="Configure shift capacities, warning thresholds, and verify server-side readiness for Supabase and OpenAI GPT-6.3 Astra"
        actions={
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Dataset</span>
          </button>
        }
      />

      {/* Plant & Shift Capacity Configuration */}
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Shift Capacity Parameters
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Changes update shift capacity utilization bars across the Planning Board and Dashboard immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="plant-name" className="block text-xs font-medium text-slate-700 mb-1">
              Manufacturing Site Name
            </label>
            <input
              id="plant-name"
              type="text"
              value={draft.plantName}
              onChange={(e) => setDraft({ ...draft, plantName: e.target.value })}
              className="w-full max-w-md px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="shift-a-cap" className="block text-xs font-medium text-slate-700 mb-1">
              Shift A (Morning · {draft.shiftAHours}) Max Capacity (units)
            </label>
            <input
              id="shift-a-cap"
              type="number"
              min={500}
              step={100}
              value={draft.shiftACapacity}
              onChange={(e) =>
                setDraft({ ...draft, shiftACapacity: Math.max(500, Number(e.target.value) || 500) })
              }
              className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="shift-b-cap" className="block text-xs font-medium text-slate-700 mb-1">
              Shift B (Afternoon / Evening · {draft.shiftBHours}) Max Capacity (units)
            </label>
            <input
              id="shift-b-cap"
              type="number"
              min={500}
              step={100}
              value={draft.shiftBCapacity}
              onChange={(e) =>
                setDraft({ ...draft, shiftBCapacity: Math.max(500, Number(e.target.value) || 500) })
              }
              className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="sat-b-cap" className="block text-xs font-medium text-slate-700 mb-1">
              Saturday Shift B Reduced Capacity Ceiling (units)
            </label>
            <input
              id="sat-b-cap"
              type="number"
              min={0}
              step={100}
              value={draft.saturdayShiftBCapacity}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  saturdayShiftBCapacity: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="warn-thresh" className="block text-xs font-medium text-slate-700 mb-1">
              Near-Capacity Warning Threshold (%)
            </label>
            <input
              id="warn-thresh"
              type="number"
              min={50}
              max={100}
              value={draft.overCapacityThresholdPct}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  overCapacityThresholdPct: Math.min(100, Math.max(50, Number(e.target.value) || 90)),
                })
              }
              className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            Operating calendar: Monday through Saturday (2 shifts per day).
          </span>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
          >
            {savedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save Shift Parameters</span>
            )}
          </button>
        </div>
      </form>

      {/* Server-Side Integration Readiness (No API Key Inputs in Frontend) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Supabase Backend Readiness
              </h2>
            </div>
            <SemanticStatusLabel
              label={integrationStatus?.supabase.configured ? 'Configured' : 'Demo Mode'}
              tone={integrationStatus?.supabase.configured ? 'good' : 'warn'}
            />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Prepared for PostgreSQL persistence and document storage via{' '}
            <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded">
              server/integrations/supabase.ts
            </code>
            . Configure <code className="font-mono text-[11px]">SUPABASE_URL</code> and{' '}
            <code className="font-mono text-[11px]">SUPABASE_SERVICE_ROLE_KEY</code> in server environment variables when ready.
          </p>

          <div className="text-xs space-y-1.5">
            <div className="font-medium text-slate-800">Prepared Schema Entities</div>
            <div className="font-mono text-[11px] text-slate-600 leading-relaxed">
              {(
                integrationStatus?.supabase.plannedTables ?? [
                  'production_weeks',
                  'references_catalog',
                  'shift_allocations',
                  'customer_programs',
                  'materials_inventory',
                  'bom_structures',
                  'knowledge_documents',
                ]
              ).join(' · ')}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900">
                OpenAI GPT-6.3 Astra Readiness
              </h2>
            </div>
            <SemanticStatusLabel
              label={integrationStatus?.openai.configured ? 'Key Detected' : 'Demo Mode'}
              tone={integrationStatus?.openai.configured ? 'good' : 'warn'}
            />
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Dedicated server-side AI endpoint at{' '}
            <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded">
              POST /api/ai/assistant
            </code>{' '}
            targeting <strong className="font-mono text-slate-900">gpt-6.3-astra</strong>. No AI API keys are accepted or stored in browser code.
          </p>

          <div className="pt-2 flex items-center gap-2 text-xs text-emerald-700 font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Credentials enforced strictly in server-side environment secrets</span>
          </div>
        </div>
      </section>
    </div>
  );
}
