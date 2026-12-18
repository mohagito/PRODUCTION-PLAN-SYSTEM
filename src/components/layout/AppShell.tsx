import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Boxes,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import type { NavigationRoute, PlantSettings, WeekSchedule } from '../../types/aps';

interface NavItem {
  id: NavigationRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'operations' | 'intelligence';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'core' },
  { id: 'planning', label: 'Planning Board', icon: CalendarRange, group: 'core' },
  { id: 'customers', label: 'Customer Programs', icon: FileSpreadsheet, group: 'operations' },
  { id: 'materials', label: 'Materials & Stock', icon: Boxes, group: 'operations' },
  { id: 'bom', label: 'References & BOM', icon: Layers, group: 'operations' },
  { id: 'knowledge', label: 'Knowledge Center', icon: BookOpen, group: 'intelligence' },
  { id: 'assistant', label: 'AI Assistant', icon: Cpu, group: 'intelligence' },
  { id: 'reports', label: 'Reports', icon: BarChart3, group: 'intelligence' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'intelligence' },
];

const ROUTE_TITLES: Record<NavigationRoute, string> = {
  dashboard: 'Dashboard',
  planning: 'Planning Board',
  customers: 'Customer Programs',
  materials: 'Materials & Stock',
  bom: 'References & BOM',
  knowledge: 'Knowledge Center',
  assistant: 'AI Assistant',
  reports: 'Reports',
  settings: 'Settings',
};

interface AppShellProps {
  activeRoute: NavigationRoute;
  onNavigate: (route: NavigationRoute) => void;
  activeWeek: WeekSchedule;
  canGoPrevWeek: boolean;
  canGoNextWeek: boolean;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  settings: PlantSettings;
  referenceCount: number;
  children: React.ReactNode;
}

export function AppShell({
  activeRoute,
  onNavigate,
  activeWeek,
  canGoPrevWeek,
  canGoNextWeek,
  onPrevWeek,
  onNextWeek,
  settings,
  referenceCount,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectRoute = (route: NavigationRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B172A] text-slate-200 select-none">
      {/* Brand Lockup */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#192B47]">
        <button
          type="button"
          onClick={() => handleSelectRoute('dashboard')}
          className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 rounded"
        >
          <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-4.5 h-4.5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="7" height="6" rx="1" />
              <rect x="14" y="4" width="7" height="6" rx="1" />
              <rect x="3" y="14" width="12" height="6" rx="1" />
              <path d="M19 14v6" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="font-display text-[13px] font-bold tracking-[0.04em] text-white leading-tight whitespace-nowrap">
              PRODUCTION PLAN
            </div>
            <div className="text-[11px] font-medium tracking-[0.12em] text-teal-300/90 leading-tight mt-0.5">
              SYSTEM · APS
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
        <div>
          <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            Core Planning
          </div>
          <ul className="space-y-0.5">
            {NAV_ITEMS.filter((i) => i.group === 'core').map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectRoute(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#162B4D] text-white'
                        : 'text-slate-300 hover:bg-[#11223D] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-teal-300' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            Master Data & Supply
          </div>
          <ul className="space-y-0.5">
            {NAV_ITEMS.filter((i) => i.group === 'operations').map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectRoute(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#162B4D] text-white'
                        : 'text-slate-300 hover:bg-[#11223D] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-teal-300' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            Knowledge & Intelligence
          </div>
          <ul className="space-y-0.5">
            {NAV_ITEMS.filter((i) => i.group === 'intelligence').map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectRoute(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#162B4D] text-white'
                        : 'text-slate-300 hover:bg-[#11223D] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-teal-300' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Quiet Plant Footer */}
      <div className="px-5 py-4 border-t border-[#192B47] text-xs text-slate-400 space-y-1">
        <div className="text-slate-200 font-medium truncate">{settings.plantName}</div>
        <div className="flex items-center justify-between text-[11.5px]">
          <span>Demo Dataset</span>
          <span className="font-mono tabular-nums text-slate-300">{referenceCount} refs</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen border-r border-slate-800/40">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full z-10 shadow-xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (Clean, single-row workspace bar) */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">
                Production Plan System
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 truncate">
                {ROUTE_TITLES[activeRoute]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Global Week Switcher */}
            <div className="hidden md:flex items-center border border-slate-200 rounded-md bg-slate-50/70">
              <button
                type="button"
                onClick={onPrevWeek}
                disabled={!canGoPrevWeek}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-l-md disabled:opacity-35 disabled:pointer-events-none transition-colors"
                aria-label="Previous week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="px-3 py-1 text-xs font-medium text-slate-800 whitespace-nowrap tabular-nums">
                <span className="font-semibold">{activeWeek.label}</span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-600">{activeWeek.dateRange}</span>
              </div>
              <button
                type="button"
                onClick={onNextWeek}
                disabled={!canGoNextWeek}
                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-r-md disabled:opacity-35 disabled:pointer-events-none transition-colors"
                aria-label="Next week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {activeRoute !== 'planning' && (
              <button
                type="button"
                onClick={() => onNavigate('planning')}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Open Planning Board
              </button>
            )}
          </div>
        </header>

        {/* Active Page Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
