import {
  BookOpen, ChartNoAxesCombined, ClipboardList, History, LayoutDashboard,
  Package, PanelLeftClose, PanelLeftOpen, RotateCcw, Settings2,
} from 'lucide-react';
import type { WorkspaceSummary } from '../types/niagapilot';
import { BrandLogo } from './BrandLogo';
import { Dialog } from './Dialog';

const links = [
  { id: 'command', label: 'Beranda', icon: LayoutDashboard },
  { id: 'inventory', label: 'Persediaan', icon: Package },
  { id: 'procurement', label: 'Pengadaan', icon: ClipboardList },
  { id: 'analytics', label: 'Arus kas', icon: ChartNoAxesCombined },
  { id: 'audit', label: 'Riwayat aktivitas', icon: History },
  { id: 'policy', label: 'Pengaturan', icon: Settings2 },
] as const;

export type NavTabId = (typeof links)[number]['id'];

interface SidebarNavProps {
  activeTab: NavTabId;
  readOnly: boolean;
  onSelectTab: (tab: NavTabId) => void;
  summary: WorkspaceSummary;
  mobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  onOpenGuide: () => void;
  onReset: () => void;
  desktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
}

export function SidebarNav({
  activeTab, onSelectTab, summary, readOnly, mobileDrawerOpen, onCloseMobileDrawer,
  onOpenGuide, onReset, desktopCollapsed, onToggleDesktopCollapse,
}: SidebarNavProps) {
  function navigation(compact: boolean) {
    const buttonClass = `tab w-full gap-3 ${compact ? 'px-0' : 'justify-start px-3.5'}`;
    return (
      <nav aria-label="Navigasi utama" className="flex flex-1 flex-col p-3 gap-1.5">
        {links.map(({ id, label, icon: Icon }) => {
          const pending = id === 'command' ? summary.pendingCheckpointsCount : 0;
          return (
            <button
              key={id} title={label} aria-label={label}
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={`${buttonClass} ${id === 'policy' ? 'mt-5' : ''}`}
            >
              <Icon size={19} />
              {!compact && label}
              {!compact && pending > 0 && <span className="ml-auto tag warning">{pending}</span>}
            </button>
          );
        })}
        <button className={buttonClass} aria-label="Panduan" title="Panduan" onClick={onOpenGuide}>
          <BookOpen size={19} />{!compact && 'Panduan'}
        </button>
        <div className="mt-auto border-t pt-3">
          <button className={buttonClass} disabled={readOnly} aria-label="Atur ulang demo" title="Atur ulang demo" onClick={onReset}>
            <RotateCcw size={18} />{!compact && 'Atur ulang demo'}
          </button>
        </div>
      </nav>
    );
  }

  return (
    <>
      <aside className={`sticky top-0 h-dvh hidden lg:flex flex-col shrink-0 bg-panel border-r overflow-y-auto ${desktopCollapsed ? 'w-[76px]' : 'w-[232px]'}`}>
        <div className={`flex items-center h-[76px] shrink-0 ${desktopCollapsed ? 'justify-center' : 'pl-5 pr-2 justify-between'}`}>
          {!desktopCollapsed && (
            <div className="flex gap-2.5 items-center text-[21px] font-extrabold tracking-[-.045em]">
              <BrandLogo size={35} />NiagaPilot
            </div>
          )}
          <button className="btn-icon" onClick={onToggleDesktopCollapse}
            aria-label={desktopCollapsed ? 'Perluas menu' : 'Ringkas menu'}>
            {desktopCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        {navigation(desktopCollapsed)}
      </aside>
      {mobileDrawerOpen && (
        <Dialog title="Menu NiagaPilot" onClose={onCloseMobileDrawer} className="max-w-sm">
          {navigation(false)}
        </Dialog>
      )}
      <nav aria-label="Menu cepat" className="fixed bottom-0 inset-x-0 z-20 lg:hidden border-t bg-panel flex justify-around pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))]">
        {links.slice(0, 4).map(({ id, label, icon: Icon }) => (
          <button key={id} className="tab flex-col gap-1 text-[13px] px-2 py-1.5"
            aria-current={activeTab === id ? 'page' : undefined} onClick={() => onSelectTab(id)}>
            <Icon size={19} />{id === 'inventory' ? 'Stok' : label}
          </button>
        ))}
      </nav>
    </>
  );
}
