import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  Database,
  Info,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  AssistantMessage,
  IncomingMaterialDelivery,
  KnowledgeDocument,
  MaterialItem,
  PlantSettings,
  ReferenceItem,
  WeekSchedule,
} from '../../types/aps';
import { buildDemoAssistantResponse, calculateWeeklyKpis } from '../../domain/planningEngine';
import { pingServerAssistantScaffold } from '../../services/apsStore';
import { PageHeader } from '../ui/IndustrialPrimitives';

const SUGGESTED_QUESTIONS = [
  "Generate next week's production plan.",
  'Which materials are missing?',
  'Can we complete customer objectives?',
  'What happens if a delivery is delayed?',
];

interface AiAssistantViewProps {
  activeWeek: WeekSchedule;
  references: ReferenceItem[];
  materials: MaterialItem[];
  incomingMaterials: IncomingMaterialDelivery[];
  documents: KnowledgeDocument[];
  settings: PlantSettings;
}

export function AiAssistantView({
  activeWeek,
  references,
  materials,
  incomingMaterials,
  documents,
  settings,
}: AiAssistantViewProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-demo',
      role: 'assistant',
      timestamp: 'Ready',
      isDemoSimulation: true,
      content: `Welcome to the PRODUCTION PLAN SYSTEM Assistant workspace. Live AI inference via OpenAI GPT-6.3 Astra is not connected yet. For this visual foundation, selecting a suggested question or entering a query runs a deterministic local demo analysis against your live ${activeWeek.label} Planning Board, Materials, and Knowledge Center dataset.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isResponding, setIsResponding] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const kpis = useMemo(
    () => calculateWeeklyKpis(activeWeek, references, materials, settings),
    [activeWeek, references, materials, settings]
  );

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isResponding) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsResponding(true);

    try {
      const live = await pingServerAssistantScaffold(trimmed);
      const response: AssistantMessage = live?.connected && live.answer
        ? {
            id: `astra-${Date.now()}`,
            role: 'assistant',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            content: live.answer,
          }
        : buildDemoAssistantResponse(trimmed, {
            activeWeek,
            references,
            materials,
            incomingMaterials,
            documents,
            settings,
          });
      setMessages((prev) => [...prev, response]);
    } catch {
      const response = buildDemoAssistantResponse(trimmed, {
        activeWeek, references, materials, incomingMaterials, documents, settings,
      });
      setMessages((prev) => [...prev, response]);
    } finally {
      setIsResponding(false);
      window.setTimeout(() => {
        scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 40);
    }
  };

  const handleResetConversation = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        timestamp: 'Ready',
        isDemoSimulation: true,
        content: `Conversation reset. Currently operating in Demo Simulation Mode against ${activeWeek.label} (${kpis.referenceCount} references). Connect OpenAI GPT-6.3 Astra server-side via /api/ai/assistant when ready for production inference.`,
      },
    ]);
  };

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto">
      <PageHeader
        title="AI Planning Assistant"
        subtitle="Demo interaction workspace prepared for OpenAI GPT-6.3 Astra server-side integration"
        actions={
          <button
            type="button"
            onClick={handleResetConversation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Thread</span>
          </button>
        }
      />

      {/* Explicit Honest Demo Mode Disclosure Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2.5 text-slate-700">
          <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <span>
            <strong className="text-slate-900">Demo Mode Active:</strong> Live AI connection is not yet enabled. Responses below are calculated locally from your current Planning Board and Stock state to preview the target workflow for{' '}
            <strong className="font-mono text-slate-900">OpenAI GPT-6.3 Astra</strong>.
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
          Route: POST /api/ai/assistant
        </span>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Conversation Panel */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-lg flex flex-col min-h-[600px] max-h-[720px]">
          {/* Suggested Questions Header Strip */}
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <div className="text-[11px] font-medium text-slate-500 mb-2">
              Suggested Operational Prompts (Demo)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendPrompt(q)}
                  disabled={isResponding}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-slate-800 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-800 rounded-md transition-colors disabled:opacity-50"
                >
                  <span className="truncate">{q}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 aps-scroll">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1">
                  <span className="font-medium text-slate-700">
                    {msg.role === 'user' ? 'Production Planner' : 'APS Assistant'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{msg.timestamp}</span>
                  {msg.isDemoSimulation && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 font-medium">Demo Simulation</span>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[92%] rounded-lg px-4 py-3.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#0B172A] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800 space-y-3.5'
                  }`}
                >
                  <p>{msg.content}</p>

                  {msg.highlights && msg.highlights.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                      {msg.highlights.map((h) => (
                        <div
                          key={h.label}
                          className="bg-white border border-slate-200 rounded-md px-3 py-2"
                        >
                          <div className="text-[10.5px] text-slate-500">{h.label}</div>
                          <div
                            className={`font-mono text-sm font-semibold tabular-nums mt-0.5 ${
                              h.tone === 'risk'
                                ? 'text-red-700'
                                : h.tone === 'warn'
                                  ? 'text-amber-700'
                                  : h.tone === 'good'
                                    ? 'text-emerald-700'
                                    : 'text-slate-900'
                            }`}
                          >
                            {h.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.tablePreview && (
                    <div className="bg-white border border-slate-200 rounded-md overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11.5px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                            {msg.tablePreview.headers.map((head) => (
                              <th key={head} className="py-2 px-3 whitespace-nowrap">
                                {head}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {msg.tablePreview.rows.map((r, rIdx) => (
                            <tr key={rIdx}>
                              {r.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-2 px-3 whitespace-nowrap ${
                                    cIdx === 0 ? 'font-mono font-semibold text-slate-900' : 'text-slate-700'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isResponding && (
              <div className="text-xs text-slate-500 font-medium">
                Calculating local demo analysis against {activeWeek.label} schedule...
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Prompt Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="p-4 border-t border-slate-200 bg-white rounded-b-lg flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about next week's plan, missing materials, capacity, or delivery delays (Demo)..."
              className="flex-1 px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || isResponding}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Run Demo Query</span>
            </button>
          </form>
        </section>

        {/* Right Column: Context & Server Architecture Readiness */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Target AI Engine Architecture
              </h2>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-500">Intended Engine</span>
                <span className="font-mono font-semibold text-slate-900">OpenAI GPT-6.3 Astra</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-500">Connection State</span>
                <span className="font-medium text-amber-700">Not Connected (Demo)</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-500">Server Endpoint</span>
                <span className="font-mono text-slate-700">/api/ai/assistant</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-slate-500">Credential Policy</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Server-side only
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Live Grounding Context
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              When OpenAI GPT-6.3 Astra and Supabase are connected, assistant queries will read directly from these structured operational tables:
            </p>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex items-center justify-between">
                <span className="text-slate-600">Active Planning Horizon</span>
                <span className="font-mono font-medium text-slate-900">{activeWeek.label}</span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-slate-600">Active References</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {kpis.referenceCount} refs
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-slate-600">Tracked Materials</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {materials.length} items
                </span>
              </div>
              <div className="py-2 flex items-center justify-between">
                <span className="text-slate-600">Incoming Shipments</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {incomingMaterials.length} POs
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-slate-600" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Knowledge Center Corpus ({documents.length})
              </h2>
            </div>
            <ul className="divide-y divide-slate-100 text-xs">
              {documents.slice(0, 5).map((doc) => (
                <li key={doc.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-700 truncate">{doc.fileName}</span>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {doc.version}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
