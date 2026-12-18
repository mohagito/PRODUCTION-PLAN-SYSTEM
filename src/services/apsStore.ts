import type {
  KnowledgeDocument,
  PlantSettings,
  ReferenceItem,
  ServerIntegrationStatus,
  WeekSchedule,
} from '../types/aps';
import {
  DEFAULT_PLANT_SETTINGS,
  DEMO_KNOWLEDGE_DOCUMENTS,
  DEMO_REFERENCES,
  DEMO_WEEKS,
} from '../data/demoDataset';

const STORAGE_KEY = 'pps_aps_demo_state_v1';

export interface PersistedApsDemoState {
  weeks: WeekSchedule[];
  references: ReferenceItem[];
  documents: KnowledgeDocument[];
  settings: PlantSettings;
}

export function loadDemoState(): PersistedApsDemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultDemoState();
    }
    const parsed = JSON.parse(raw) as Partial<PersistedApsDemoState>;
    if (!Array.isArray(parsed.weeks) || !Array.isArray(parsed.references)) {
      return getDefaultDemoState();
    }
    return {
      weeks: parsed.weeks,
      references: parsed.references,
      documents: Array.isArray(parsed.documents) ? parsed.documents : DEMO_KNOWLEDGE_DOCUMENTS,
      settings: parsed.settings ? { ...DEFAULT_PLANT_SETTINGS, ...parsed.settings } : DEFAULT_PLANT_SETTINGS,
    };
  } catch {
    return getDefaultDemoState();
  }
}

export function getDefaultDemoState(): PersistedApsDemoState {
  return {
    weeks: structuredClone(DEMO_WEEKS),
    references: structuredClone(DEMO_REFERENCES),
    documents: structuredClone(DEMO_KNOWLEDGE_DOCUMENTS),
    settings: structuredClone(DEFAULT_PLANT_SETTINGS),
  };
}

export function saveDemoState(state: PersistedApsDemoState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in demo mode
  }
}

export function clearDemoState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Clean client-to-server integration calls prepared for Supabase & OpenAI GPT-6.3 Astra.
 * Never passes or stores secrets on the frontend.
 */
export async function fetchServerIntegrationStatus(): Promise<ServerIntegrationStatus | null> {
  try {
    const res = await fetch('/api/integrations/status');
    if (!res.ok) return null;
    return (await res.json()) as ServerIntegrationStatus;
  } catch {
    return null;
  }
}

export async function notifyServerDocumentUpload(payload: {
  name: string;
  category: string;
  sizeBytes: number;
}): Promise<boolean> {
  try {
    const res = await fetch('/api/knowledge/documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pingServerAssistantScaffold(prompt: string): Promise<{
  connected: boolean;
  targetModel: string;
  answer?: string;
} | null> {
  try {
    const res = await fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      connected: Boolean(data.connected),
      targetModel: String(data.targetModel || 'gpt-6.3-astra'),
      answer: typeof data.answer === 'string' ? data.answer : undefined,
    };
  } catch {
    return null;
  }
}
