import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { WorkspaceSummary } from '../types/niagapilot';
import { BrandLogo } from './BrandLogo';
import {
  IconCashTrajectory,
  IconEngineChip,
  IconGuardrailShield,
  IconLedgerDocs,
  IconMissionCore,
  IconOmniWarehouse,
  IconPulseWebhook,
} from './NiagaIcons';

export type NavTabId =
  | 'command'
  | 'inventory'
  | 'procurement'
  | 'analytics'
  | 'policy'
  | 'audit';

interface SidebarNavProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  summary: WorkspaceSummary;
  apiBaseUrl: string;
  mobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  desktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTabId;
  label: string;
  mobileLabel: string;
  subtitle: string;
  icon: typeof IconMissionCore;
}> = [
  {
    id: 'command',
    label: 'Command Center',
    mobileLabel: 'Misi AI',
    subtitle: 'Agent & HITL Gate',
    icon: IconMissionCore,
  },
  {
    id: 'inventory',
    label: 'Inventori & Kanal',
    mobileLabel: 'Stok',
    subtitle: 'Stok & Flash Spike',
    icon: IconOmniWarehouse,
  },
  {
    id: 'procurement',
    label: 'Pengadaan & Dokumen',
    mobileLabel: 'Dokumen',
    subtitle: 'PO, Promo, B2B',
    icon: IconLedgerDocs,
  },
  {
    id: 'analytics',
    label: 'Analitik & Forecast',
    mobileLabel: 'Grafik',
    subtitle: 'Proyeksi Kas 14H',
    icon: IconCashTrajectory,
  },
  {
    id: 'policy',
    label: 'Kebijakan HITL',
    mobileLabel: 'Policy',
    subtitle: 'Guardrail & RBAC',
    icon: IconGuardrailShield,
  },
  {
    id: 'audit',
    label: 'Audit & Webhook',
    mobileLabel: 'Audit',
    subtitle: 'Trace & HTTP Log',
    icon: IconPulseWebhook,
  },
];

export function SidebarNav({
  activeTab,
  onSelectTab,
  summary,
  apiBaseUrl,
  mobileDrawerOpen,
  onCloseMobileDrawer,
  desktopCollapsed,
  onToggleDesktopCollapse,
}: SidebarNavProps) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeTab)
  );

  function getBadge(id: NavTabId): { value: number; tone: 'amber' | 'rose' | 'emerald' } | null {
    if (id === 'command' && summary.pendingCheckpointsCount > 0) {
      return { value: summary.pendingCheckpointsCount, tone: 'amber' };
    }
    if (id === 'inventory' && summary.criticalSkusCount > 0) {
      return { value: summary.criticalSkusCount, tone: 'rose' };
    }
    if (id === 'audit' && summary.totalWebhooksDispatched > 0) {
      return { value: summary.totalWebhooksDispatched, tone: 'emerald' };
    }
    return null;
  }

  const badgeClasses: Record<string, string> = {
    amber: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
    rose: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
    emerald: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
  };

  const sidebarContent = (isDrawer: boolean, collapsed: boolean) => (
    <div className="flex flex-col h-full">
      {/* Header + Collapse/Close Button */}
      <div
        className={`h-16 flex items-center border-b border-white/[0.07] shrink-0 transition-all duration-300 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4 gap-2'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo size={collapsed ? 34 : 38} animated />
          {!collapsed && (
            <div className="min-w-0 animate-fade-in">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm tracking-tight text-zinc-50">
                  Niaga
                  <span className="bg-gradient-to-r from-emerald-400 to-cyan-300 bg-clip-text text-transparent">
                    Pilot
                  </span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">Human-AI Ops Copilot</p>
            </div>
          )}
        </div>

        {isDrawer ? (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            className="p-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleDesktopCollapse}
              className="p-1.5 rounded-lg border border-white/[0.08] bg-zinc-900/70 text-zinc-400 hover:text-emerald-300 hover:border-emerald-500/40 transition shrink-0"
              aria-label="Tutup sidebar"
              title="Ciutkan Sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Expand Toggle Button when Collapsed */}
      {!isDrawer && collapsed && (
        <div className="px-2 pt-2.5 flex justify-center">
          <button
            type="button"
            onClick={onToggleDesktopCollapse}
            className="w-full py-1.5 rounded-xl border border-white/[0.08] bg-zinc-900/70 text-zinc-400 hover:text-emerald-300 hover:border-emerald-500/40 transition flex items-center justify-center"
            aria-label="Buka sidebar"
            title="Perluas Sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation List with Vertical Sliding Active Indicator */}
      <nav className="flex-1 p-3 overflow-y-auto overflow-x-hidden">
        {!collapsed && (
          <p className="px-3 pt-1 pb-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            Workspace Modules
          </p>
        )}

        <div className="relative flex flex-col gap-1.5">
          {/* Sliding Active Background Pill & Left Glow Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 h-[52px] rounded-xl bg-gradient-to-r from-emerald-500/20 via-emerald-500/10 to-teal-500/5 border border-emerald-500/35 shadow-[0_8px_24px_rgba(16,185,129,0.16)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: `translateY(${activeIndex * 58}px)`,
            }}
          >
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-emerald-300 to-cyan-400 shadow-[0_0_12px_rgba(52,211,153,0.95)]" />
          </div>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge = getBadge(item.id);

            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? `${item.label} — ${item.subtitle}` : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  if (isDrawer) onCloseMobileDrawer();
                }}
                className={`group relative z-10 w-full h-[52px] flex items-center rounded-xl text-left transition-colors duration-200 ${
                  collapsed ? 'justify-center px-0' : 'justify-between px-3 gap-2'
                } ${
                  active
                    ? 'text-zinc-50'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.03]'
                }`}
              >
                <div className={`flex items-center min-w-0 ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
                  <div
                    className={`relative w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 shrink-0 ${
                      active
                        ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40 scale-105'
                        : 'bg-zinc-900/80 text-zinc-500 group-hover:text-zinc-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {collapsed && badge && (
                      <span
                        className={`absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full text-[9px] font-mono font-bold flex items-center justify-center ${
                          badge.tone === 'amber'
                            ? 'bg-amber-400 text-zinc-950'
                            : badge.tone === 'rose'
                              ? 'bg-rose-500 text-white'
                              : 'bg-emerald-400 text-zinc-950'
                        }`}
                      >
                        {badge.value}
                      </span>
                    )}
                  </div>

                  {!collapsed && (
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.label}</div>
                      <div className="text-[11px] text-zinc-500 truncate">{item.subtitle}</div>
                    </div>
                  )}
                </div>

                {!collapsed && badge && (
                  <span
                    className={`text-[11px] font-mono px-1.5 py-0.5 rounded-md shrink-0 ${
                      badgeClasses[badge.tone]
                    } ${badge.tone === 'amber' ? 'animate-pulse' : ''}`}
                  >
                    {badge.value}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Telemetry Footer */}
      {collapsed ? (
        <div
          className="p-2.5 m-2.5 rounded-xl bg-zinc-900/80 border border-white/[0.07] flex items-center justify-center shrink-0"
          title={`AI: ${summary.aiMode.toUpperCase()} • Storage: ${summary.storageDriver.toUpperCase()}`}
        >
          <IconEngineChip className="w-4 h-4 text-emerald-400" />
        </div>
      ) : (
        <div className="p-3.5 m-3 rounded-2xl bg-zinc-900/80 border border-white/[0.07] space-y-2 shrink-0">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-400 flex items-center gap-1.5">
              <IconEngineChip className="w-3.5 h-3.5 text-indigo-400" />
              AI Engine
            </span>
            <span className="font-mono text-indigo-300 uppercase font-semibold">{summary.aiMode}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-400">Storage Driver</span>
            <span className="font-mono text-emerald-300 uppercase font-semibold">{summary.storageDriver}</span>
          </div>
          <div
            className="pt-1.5 border-t border-white/[0.06] text-[10px] font-mono text-zinc-500 truncate"
            title={apiBaseUrl}
          >
            {apiBaseUrl}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Fixed / Sticky Collapsible Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:shrink-0 border-r border-white/[0.07] bg-[#0A0A0F]/95 backdrop-blur-xl z-30 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          desktopCollapsed ? 'lg:w-[76px]' : 'lg:w-64'
        }`}
      >
        {sidebarContent(false, desktopCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex animate-fade-in">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobileDrawer}
          />
          <div className="relative w-72 max-w-[82vw] h-full bg-[#0A0A0F] border-r border-white/[0.09] shadow-2xl z-10">
            {sidebarContent(true, false)}
          </div>
        </div>
      )}

      {/* Mobile Floating Pill Spotlight Bottom Navigation */}
      <nav
        aria-label="Navigasi Mobile"
        className="lg:hidden fixed bottom-3 inset-x-2.5 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[480px] z-40 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="relative rounded-full overflow-hidden border border-emerald-400/20 bg-[#081014]/92 backdrop-blur-2xl shadow-[0_14px_38px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.09)] px-2.5 sm:px-4">
          <div className="relative grid grid-cols-6">
            {/* Animated Sliding Spotlight Beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${100 / NAV_ITEMS.length}%`,
                transform: `translateX(${activeIndex * 100}%)`,
              }}
            >
              <div className="mx-auto w-7 h-[3px] rounded-b-full bg-gradient-to-r from-emerald-300 via-cyan-200 to-emerald-300 shadow-[0_0_14px_2px_rgba(52,211,153,0.95)]" />
              <div
                className="mx-auto w-full h-full"
                style={{
                  clipPath: 'polygon(26% 0%, 74% 0%, 100% 100%, 0% 100%)',
                  background:
                    'linear-gradient(180deg, rgba(52, 211, 153, 0.36) 0%, rgba(34, 211, 238, 0.14) 56%, rgba(16, 185, 129, 0) 100%)',
                }}
              />
            </div>

            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const badge = getBadge(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative z-10 flex flex-col items-center justify-center py-2.5 px-0.5 transition-all duration-300 ${
                    active ? 'text-white' : 'text-zinc-400/80 hover:text-zinc-200'
                  }`}
                >
                  <div className="relative">
                    <Icon
                      className={`w-4 h-4 transition-all duration-300 ${
                        active
                          ? 'scale-110 text-white drop-shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                          : ''
                      }`}
                    />
                    {badge && (
                      <span
                        className={`absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full text-[9px] font-mono font-bold flex items-center justify-center ${
                          badge.tone === 'amber'
                            ? 'bg-amber-400 text-zinc-950'
                            : badge.tone === 'rose'
                              ? 'bg-rose-500 text-white'
                              : 'bg-emerald-400 text-zinc-950'
                        }`}
                      >
                        {badge.value}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] mt-1 truncate max-w-full transition-colors duration-300 ${
                      active ? 'font-bold text-white' : 'font-medium'
                    }`}
                  >
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
