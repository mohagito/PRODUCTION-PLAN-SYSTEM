import React, { useEffect, useState } from 'react';
import type {
  KnowledgeDocument,
  NavigationRoute,
  PlantSettings,
  ReferenceItem,
  ShiftSlotKey,
  WeekSchedule,
  WeeklyShiftGrid,
} from './types/aps';
import {
  DEMO_CUSTOMER_PROGRAMS,
  DEMO_INCOMING_MATERIALS,
  DEMO_MATERIALS,
} from './data/demoDataset';
import { SHIFT_SLOTS, calculateRowMetrics } from './domain/planningEngine';
import {
  clearDemoState,
  getDefaultDemoState,
  loadDemoState,
  saveDemoState,
} from './services/apsStore';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/dashboard/DashboardView';
import { PlanningBoardView } from './components/planning/PlanningBoardView';
import { KnowledgeCenterView } from './components/knowledge/KnowledgeCenterView';
import { AiAssistantView } from './components/assistant/AiAssistantView';
import { CustomerProgramsView } from './components/operations/CustomerProgramsView';
import { MaterialsStockView } from './components/operations/MaterialsStockView';
import { ReferencesBomView } from './components/operations/ReferencesBomView';
import { ReportsView } from './components/operations/ReportsView';
import { SettingsView } from './components/operations/SettingsView';

export default function App() {
  const [state, setState] = useState(() => loadDemoState());
  const [activeRoute, setActiveRoute] = useState<NavigationRoute>('planning');
  // Default to active current week (Week 51, index 1)
  const [activeWeekIndex, setActiveWeekIndex] = useState<number>(1);
  const [boardCustomerFilter, setBoardCustomerFilter] = useState<string>('All');
  const [boardInspectRefId, setBoardInspectRefId] = useState<string | null>(null);

  useEffect(() => {
    saveDemoState(state);
  }, [state]);

  const activeWeek: WeekSchedule = state.weeks[activeWeekIndex] ?? state.weeks[0];

  const handleUpdateCell = (
    weekId: string,
    referenceId: string,
    slot: ShiftSlotKey,
    field: 'planned' | 'actual',
    value: number
  ) => {
    setState((prev) => ({
      ...prev,
      weeks: prev.weeks.map((week) => {
        if (week.id !== weekId) return week;
        return {
          ...week,
          rows: week.rows.map((row) => {
            if (row.referenceId !== referenceId) return row;
            const currentCell = row.shifts[slot] ?? { planned: 0, actual: 0 };
            return {
              ...row,
              shifts: {
                ...row.shifts,
                [slot]: {
                  ...currentCell,
                  [field]: value,
                },
              },
            };
          }),
        };
      }),
    }));
  };

  const handleUpdateObjective = (weekId: string, referenceId: string, objective: number) => {
    setState((prev) => ({
      ...prev,
      weeks: prev.weeks.map((week) => {
        if (week.id !== weekId) return week;
        return {
          ...week,
          rows: week.rows.map((row) =>
            row.referenceId === referenceId ? { ...row, customerObjective: objective } : row
          ),
        };
      }),
    }));
  };

  const handleAutoBalanceGap = (weekId: string, referenceId: string) => {
    setState((prev) => ({
      ...prev,
      weeks: prev.weeks.map((week) => {
        if (week.id !== weekId) return week;
        return {
          ...week,
          rows: week.rows.map((row) => {
            if (row.referenceId !== referenceId) return row;
            const metrics = calculateRowMetrics(row);
            if (metrics.remaining <= 0) return row;

            const half = Math.ceil(metrics.remaining / 2 / 10) * 10;
            const remainder = Math.max(0, metrics.remaining - half);
            const satA = row.shifts.sat_A ?? { planned: 0, actual: 0 };
            const friB = row.shifts.fri_B ?? { planned: 0, actual: 0 };

            return {
              ...row,
              shifts: {
                ...row.shifts,
                fri_B: { ...friB, planned: friB.planned + half },
                sat_A: { ...satA, planned: satA.planned + remainder },
              },
            };
          }),
        };
      }),
    }));
  };

  const handleAddReference = (newRef: ReferenceItem, objective: number) => {
    const emptyShifts = {} as WeeklyShiftGrid;
    for (const { slot } of SHIFT_SLOTS) {
      emptyShifts[slot] = { planned: 0, actual: 0 };
    }
    const splitA = Math.round((objective * 0.5) / 10) * 10;
    const splitB = Math.max(0, objective - splitA);
    emptyShifts.thu_A = { planned: splitA, actual: 0 };
    emptyShifts.fri_A = { planned: splitB, actual: 0 };

    setState((prev) => ({
      ...prev,
      references: [...prev.references, newRef],
      weeks: prev.weeks.map((w) => ({
        ...w,
        rows: [
          ...w.rows,
          {
            referenceId: newRef.id,
            customerObjective: objective,
            dueDay: 'fri',
            priority: 'Standard',
            materialCoveragePct: 100,
            shifts: structuredClone(emptyShifts),
          },
        ],
      })),
    }));
  };

  const handleAddDocument = (doc: KnowledgeDocument) => {
    setState((prev) => ({
      ...prev,
      documents: [doc, ...prev.documents],
    }));
  };

  const handleUpdateDocumentStatus = (id: string, status: KnowledgeDocument['status']) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) => (d.id === id ? { ...d, status } : d)),
    }));
  };

  const handleDeleteDocument = (id: string) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
  };

  const handleUpdateSettings = (nextSettings: PlantSettings) => {
    setState((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
  };

  const handleResetDemoData = () => {
    clearDemoState();
    setState(getDefaultDemoState());
    setActiveWeekIndex(1);
    setBoardCustomerFilter('All');
    setBoardInspectRefId(null);
  };

  const openBoardWithCustomer = (customer: string) => {
    setBoardCustomerFilter(customer);
    setBoardInspectRefId(null);
    setActiveRoute('planning');
  };

  const openBoardWithReference = (referenceId: string) => {
    setBoardCustomerFilter('All');
    setBoardInspectRefId(referenceId);
    setActiveRoute('planning');
  };

  return (
    <AppShell
      activeRoute={activeRoute}
      onNavigate={(route) => {
        if (route !== 'planning') {
          setBoardCustomerFilter('All');
          setBoardInspectRefId(null);
        }
        setActiveRoute(route);
      }}
      activeWeek={activeWeek}
      canGoPrevWeek={activeWeekIndex > 0}
      canGoNextWeek={activeWeekIndex < state.weeks.length - 1}
      onPrevWeek={() => setActiveWeekIndex((i) => Math.max(0, i - 1))}
      onNextWeek={() => setActiveWeekIndex((i) => Math.min(state.weeks.length - 1, i + 1))}
      settings={state.settings}
      referenceCount={state.references.length}
    >
      {activeRoute === 'dashboard' && (
        <DashboardView
          activeWeek={activeWeek}
          references={state.references}
          materials={DEMO_MATERIALS}
          incomingMaterials={DEMO_INCOMING_MATERIALS}
          settings={state.settings}
          onNavigate={setActiveRoute}
          onInspectReferenceOnBoard={openBoardWithReference}
        />
      )}

      {activeRoute === 'planning' && (
        <PlanningBoardView
          key={`${boardCustomerFilter}-${boardInspectRefId ?? 'none'}`}
          weeks={state.weeks}
          activeWeekIndex={activeWeekIndex}
          onSelectWeekIndex={setActiveWeekIndex}
          references={state.references}
          materials={DEMO_MATERIALS}
          incomingMaterials={DEMO_INCOMING_MATERIALS}
          settings={state.settings}
          initialCustomerFilter={boardCustomerFilter}
          initialInspectReferenceId={boardInspectRefId}
          onClearInitialInspect={() => setBoardInspectRefId(null)}
          onUpdateCell={handleUpdateCell}
          onUpdateObjective={handleUpdateObjective}
          onAutoBalanceGap={handleAutoBalanceGap}
          onAddReference={handleAddReference}
        />
      )}

      {activeRoute === 'customers' && (
        <CustomerProgramsView
          programs={DEMO_CUSTOMER_PROGRAMS}
          activeWeek={activeWeek}
          references={state.references}
          onOpenCustomerOnBoard={openBoardWithCustomer}
        />
      )}

      {activeRoute === 'materials' && (
        <MaterialsStockView
          materials={DEMO_MATERIALS}
          incomingMaterials={DEMO_INCOMING_MATERIALS}
          references={state.references}
        />
      )}

      {activeRoute === 'bom' && (
        <ReferencesBomView
          references={state.references}
          materials={DEMO_MATERIALS}
          activeWeek={activeWeek}
          onInspectOnBoard={openBoardWithReference}
        />
      )}

      {activeRoute === 'knowledge' && (
        <KnowledgeCenterView
          documents={state.documents}
          onAddDocument={handleAddDocument}
          onUpdateDocumentStatus={handleUpdateDocumentStatus}
          onDeleteDocument={handleDeleteDocument}
        />
      )}

      {activeRoute === 'assistant' && (
        <AiAssistantView
          activeWeek={activeWeek}
          references={state.references}
          materials={DEMO_MATERIALS}
          incomingMaterials={DEMO_INCOMING_MATERIALS}
          documents={state.documents}
          settings={state.settings}
        />
      )}

      {activeRoute === 'reports' && (
        <ReportsView
          activeWeek={activeWeek}
          references={state.references}
          materials={DEMO_MATERIALS}
          settings={state.settings}
        />
      )}

      {activeRoute === 'settings' && (
        <SettingsView
          settings={state.settings}
          onUpdateSettings={handleUpdateSettings}
          onResetDemoData={handleResetDemoData}
        />
      )}
    </AppShell>
  );
}
