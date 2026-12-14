import { Check, ChevronDown, Menu, Moon, Store, Sun } from 'lucide-react';
import { useState } from 'react';
import type { DemoAccount, WorkspaceSummary } from '../types/niagapilot';
import { API_BASE_URL } from '../lib/api';
import { Dialog } from './Dialog';

const roles = {
  owner_approver: 'Pemilik usaha',
  ops_manager: 'Manajer operasional',
  auditor_viewer: 'Auditor',
};

interface TopBarProps {
  storeName: string;
  accounts: DemoAccount[];
  activeAccount: DemoAccount;
  onSelectAccount: (account: DemoAccount) => void;
  summary: WorkspaceSummary;
  onOpenMobileDrawer: () => void;
}

export function ThemeSwitch() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');

  function selectTheme(theme: 'light' | 'dark') {
    document.documentElement.dataset.theme = theme;
    setDark(theme === 'dark');
    try {
      localStorage.setItem('niagapilot_theme', theme);
    } catch {
      // Private browsing may allow the theme change only for this page.
    }
  }

  return (
    <div role="group" aria-label="Tema tampilan" className="flex rounded-xl bg-subtle p-1 shrink-0">
      {(['light', 'dark'] as const).map((theme) => {
        const active = dark === (theme === 'dark');
        const label = theme === 'dark' ? 'Mode gelap' : 'Mode terang';
        const Icon = theme === 'dark' ? Moon : Sun;
        return (
          <button key={theme} type="button" title={label} aria-label={label} aria-pressed={active}
            onClick={() => selectTheme(theme)}
            className={`flex items-center justify-center size-11 rounded-lg ${active ? 'bg-panel text-brand shadow-sm' : 'text-muted hover:text-ink'}`}>
            <Icon size={19} />
          </button>
        );
      })}
    </div>
  );
}

export function TopBar({
  storeName, accounts, activeAccount, onSelectAccount, summary, onOpenMobileDrawer,
}: TopBarProps) {
  const [showAccounts, setShowAccounts] = useState(false);
  const initials = activeAccount.name.split(' ').map((word) => word[0]).slice(0, 2).join('');
  return (
    <header className="sticky top-0 z-20 border-b bg-panel">
      <div className="mx-auto max-w-[1480px] h-[68px] lg:h-[76px] px-3 sm:px-6 xl:px-9 flex gap-2 sm:gap-5 items-center">
        <button className="btn-icon lg:hidden -ml-2" aria-label="Buka menu" onClick={onOpenMobileDrawer}>
          <Menu size={22} />
        </button>
        <div className="flex gap-2.5 min-w-0 items-center mr-auto">
          <Store size={20} className="text-brand hidden sm:block shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-extrabold sm:hidden">NiagaPilot</div>
            <div title={storeName} className="truncate text-[13px] text-muted sm:text-base sm:font-semibold sm:text-ink">{storeName}</div>
          </div>
          <span className="tag hidden md:inline-flex">Toko demo</span>
        </div>
        <ThemeSwitch />
        <div className="h-7 border-r hidden sm:block" />
        <button className="flex items-center gap-2.5 rounded-lg min-h-11 hover:bg-subtle px-1 sm:px-2"
          aria-label={`Pilih akun demo, ${activeAccount.name}`} onClick={() => setShowAccounts(true)}>
          <span className="w-10 h-10 rounded-full bg-tint text-brand font-bold text-sm grid place-items-center">{initials}</span>
          <span className="hidden sm:grid text-left gap-0.5">
            <strong className="text-sm">{activeAccount.name}</strong>
            <span className="text-[13px] text-muted">{roles[activeAccount.role]}</span>
          </span>
          <ChevronDown className="hidden sm:block text-muted" size={16} />
        </button>
      </div>
      {showAccounts && (
        <Dialog title="Pilih akun demo" onClose={() => setShowAccounts(false)}>
          <div className="p-4 space-y-3">
            {accounts.map((account) => {
              const active = account.id === activeAccount.id;
              return (
                <button key={account.id} aria-pressed={active} onClick={() => {
                  onSelectAccount(account);
                  setShowAccounts(false);
                }} className={`w-full text-left border rounded-xl p-4 text-sm space-y-1.5 ${active ? 'bg-tint border-brand' : 'hover:bg-subtle'}`}>
                  <span className="flex justify-between items-center font-bold">{account.name}{active && <Check size={18} />}</span>
                  <span className="block text-brand font-semibold">{roles[account.role]}</span>
                  <span className="block text-muted break-words">{account.email} · {account.demoPasscode}</span>
                </button>
              );
            })}
            <details className="muted">
              <summary className="cursor-pointer py-2">Informasi teknis demo</summary>
              <p className="break-all">API {API_BASE_URL}</p>
              <p>Penyimpanan {summary.storageDriver} · Mesin {summary.aiMode}</p>
              {summary.persistenceWarning && <p className="text-warning">{summary.persistenceWarning}</p>}
            </details>
          </div>
        </Dialog>
      )}
    </header>
  );
}
