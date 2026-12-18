export type NavigationRoute =
  | 'dashboard'
  | 'planning'
  | 'customers'
  | 'materials'
  | 'bom'
  | 'knowledge'
  | 'assistant'
  | 'reports'
  | 'settings';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';
export type ShiftKey = 'A' | 'B';
export type ShiftSlotKey = `${DayKey}_${ShiftKey}`;

export type ProductionLine =
  | 'Line 1 — Stamping'
  | 'Line 2 — CNC Machining'
  | 'Line 3 — Sub-Assembly'
  | 'Line 4 — Final Assembly';

export type PlanStatus = 'Completed' | 'On Track' | 'At Risk' | 'Shortage' | 'Overplanned';

export type DisplayMode = 'planned' | 'actual' | 'comparison';
export type PlanningViewMode = 'table' | 'timeline';

export interface BomComponentLink {
  materialId: string;
  quantityPerUnit: number;
  unit: string;
}

export interface ReferenceItem {
  id: string;
  code: string;
  name: string;
  customer: string;
  line: ProductionLine;
  family: string;
  standardShiftRate: number; // Max units per shift on assigned line
  batchSize: number;
  setupMinutes: number;
  unitWeightKg: number;
  bom: BomComponentLink[];
}

export interface ShiftCellValue {
  planned: number;
  actual: number;
}

export type WeeklyShiftGrid = Record<ShiftSlotKey, ShiftCellValue>;

export interface ReferenceWeekPlan {
  referenceId: string;
  customerObjective: number;
  dueDay: DayKey;
  priority: 'Critical' | 'High' | 'Standard';
  materialCoveragePct: number;
  notes?: string;
  shifts: WeeklyShiftGrid;
}

export interface WeekSchedule {
  id: string; // e.g., '2026-W51'
  label: string; // e.g., 'Week 51'
  dateRange: string; // e.g., 'Dec 14 – Dec 19, 2026'
  dayDates: Record<DayKey, string>; // e.g., { mon: 'Dec 14', ... }
  status: 'Closed' | 'Active' | 'Draft';
  rows: ReferenceWeekPlan[];
}

export interface CustomerProgram {
  id: string;
  customer: string;
  programCode: string;
  ediRevision: string;
  contractHorizon: string;
  deliveryWindow: string;
  priority: 'Critical' | 'High' | 'Standard';
  contactName: string;
  referenceIds: string[];
  lastSyncDate: string;
}

export interface MaterialItem {
  id: string;
  code: string;
  name: string;
  category: 'Steel & Alloy' | 'Electronics' | 'Fasteners & Seals' | 'Molded Polymers' | 'Sub-Components';
  unit: string;
  onHand: number;
  reservedWeekly: number;
  safetyStock: number;
  supplier: string;
  leadTimeDays: number;
  nextDeliveryDate: string | null;
  nextDeliveryQty: number;
}

export interface IncomingMaterialDelivery {
  id: string;
  poNumber: string;
  materialId: string;
  materialCode: string;
  materialName: string;
  supplier: string;
  quantity: number;
  unit: string;
  expectedDay: string;
  expectedShift: ShiftKey;
  status: 'Confirmed' | 'In Transit' | 'Delayed';
  impactedReferences: string[];
}

export type KnowledgeCategory =
  | 'Customer Programs'
  | 'BOM'
  | 'Materials'
  | 'Production Procedures'
  | 'Company Rules'
  | 'Capacity'
  | 'Other';

export type DocumentFileType = 'PDF' | 'Excel' | 'CSV' | 'Word' | 'TXT';

export type DocumentProcessingStatus = 'Uploaded' | 'Parsing' | 'Demo Indexed' | 'Review Needed';

export interface KnowledgeDocument {
  id: string;
  fileName: string;
  fileType: DocumentFileType;
  category: KnowledgeCategory;
  version: string;
  uploadDate: string;
  uploadedBy: string;
  sizeLabel: string;
  status: DocumentProcessingStatus;
  summary: string;
  extractedPreview: Array<{ field: string; value: string }>;
}

export interface PlantSettings {
  plantName: string;
  shiftALabel: string;
  shiftAHours: string;
  shiftACapacity: number; // Max plant units per Shift A
  shiftBLabel: string;
  shiftBHours: string;
  shiftBCapacity: number; // Max plant units per Shift B
  saturdayShiftBCapacity: number; // Optional reduced Saturday evening shift
  operatingDays: DayKey[];
  overCapacityThresholdPct: number;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  content: string;
  highlights?: Array<{ label: string; value: string; tone?: 'neutral' | 'good' | 'warn' | 'risk' }>;
  tablePreview?: {
    headers: string[];
    rows: string[][];
  };
  isDemoSimulation?: boolean;
}

export interface ServerIntegrationStatus {
  platform: string;
  environmentMode: 'demo' | 'live';
  supabase: {
    configured: boolean;
    mode: 'demo' | 'live';
    urlConfigured: boolean;
    serviceKeyConfigured: boolean;
    plannedTables: string[];
  };
  openai: {
    configured: boolean;
    mode: 'demo' | 'live';
    targetModel: string;
    endpoint: string;
  };
  timestamp: string;
}
