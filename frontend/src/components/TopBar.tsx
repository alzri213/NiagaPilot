import { Menu, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type { DemoAccount, WorkspaceSummary } from '../types/niagapilot';
import { BrandLogo } from './BrandLogo';
import { IconAgentBrain, IconDemoPass, IconGuideBook, IconResetOrbit, IconRoleBadge } from './NiagaIcons';
import { SleekDropdown } from './SleekDropdown';

interface TopBarProps {
  storeName: string;
  storeTagline: string;
  accounts: DemoAccount[];
  activeAccount: DemoAccount;
  onSelectAccount: (account: DemoAccount) => void;
  onResetDemo: () => Promise<void>;
  isResetting: boolean;
  summary: WorkspaceSummary;
  onOpenMobileDrawer: () => void;
  onOpenGuide: () => void;
}

export function TopBar({
  storeName,
  storeTagline,
  accounts,
  activeAccount,
  onSelectAccount,
  onResetDemo,
  isResetting,
  summary,
  onOpenMobileDrawer,
  onOpenGuide,
}: TopBarProps) {
  const [showCredentials, setShowCredentials] = useState(false);

  const aiBadge =
    summary.aiMode === 'gemini'
      ? { label: 'Live Gemini Tool-Calling', shortLabel: 'Gemini AI', cls: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300' }
      : summary.aiMode === 'openai'
        ? { label: 'Live OpenAI Tool-Calling', shortLabel: 'OpenAI', cls: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300' }
        : { label: 'Deterministic Demo Engine', shortLabel: 'Demo Engine', cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0A0A0F]/80 backdrop-blur-xl px-3.5 sm:px-6 py-2.5 sm:py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Mobile Drawer Button + Store Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileDrawer}
              className="lg:hidden p-2 rounded-xl border border-zinc-800 bg-zinc-900/90 text-zinc-200 hover:bg-zinc-800 shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>

            <BrandLogo size={34} animated className="lg:hidden" />

            <div className="min-w-0">
              <div className="lg:hidden text-[10px] font-extrabold tracking-tight leading-none mb-0.5">
                Niaga<span className="text-emerald-400">Pilot</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-bold text-zinc-50 truncate">
                  {storeName}
                </h1>
                <span className={`inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium px-2 sm:px-2.5 py-0.5 rounded-full border ${aiBadge.cls}`}>
                  <IconAgentBrain className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{aiBadge.label}</span>
                  <span className="sm:hidden">{aiBadge.shortLabel}</span>
                </span>
                {summary.persistenceWarning && (
                  <span
                    className="hidden md:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-300"
                    title={summary.persistenceWarning}
                  >
                    <ShieldAlert className="w-3 h-3" />
                    Ephemeral /tmp
                  </span>
                )}
              </div>
              <p className="hidden sm:block text-xs text-zinc-400 truncate mt-0.5">{storeTagline}</p>
            </div>
          </div>

          {/* Right: Role Switcher + Credentials + Reset */}
          <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <SleekDropdown
              ariaLabel="Pilih Akun Demo"
              value={activeAccount.id}
              align="right"
              className="flex-1 sm:flex-initial min-w-0 sm:max-w-[300px]"
              menuWidthClass="w-72 sm:w-80"
              icon={<IconRoleBadge className="w-4 h-4 text-emerald-400" />}
              options={accounts.map((acc) => ({
                value: acc.id,
                label: acc.name,
                subtitle: acc.roleLabel,
                badge:
                  acc.role === 'owner_approver'
                    ? 'FULL ACCESS'
                    : acc.role === 'ops_manager'
                      ? 'RBAC LIMIT'
                      : 'READ ONLY',
                dotColor:
                  acc.role === 'owner_approver'
                    ? 'emerald'
                    : acc.role === 'ops_manager'
                      ? 'indigo'
                      : 'amber',
              }))}
              onChange={(accountId) => {
                const found = accounts.find((a) => a.id === accountId);
                if (found) onSelectAccount(found);
              }}
            />

            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20 hover:border-indigo-400/60 transition shrink-0"
              title="Buka Buku Panduan Mekanisme NiagaPilot"
            >
              <IconGuideBook className="w-3.5 h-3.5 text-indigo-300" />
              <span className="hidden sm:inline">Panduan</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCredentials(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-xl border border-white/[0.08] bg-zinc-900/90 text-zinc-300 hover:border-indigo-500/40 hover:text-zinc-100 transition shrink-0"
              title="Lihat Kredensial Akun Demo"
            >
              <IconDemoPass className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden md:inline">Akun Demo</span>
            </button>

            <button
              type="button"
              disabled={isResetting}
              onClick={() => void onResetDemo()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 sm:px-3 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 transition shrink-0"
              title="Reset Data Dummy ke Kondisi Awal"
            >
              <IconResetOrbit className={`w-3.5 h-3.5 text-emerald-400 ${isResetting ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isResetting ? 'Mereset...' : 'Reset Demo'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Demo Credentials Quick Switcher Modal */}
      {showCredentials && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-xl rounded-2xl glass-card p-5 space-y-4 animate-fade-slide-up">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-zinc-100">Kredensial &amp; Mode Demo Tanpa Hambatan</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Pilih peran di bawah untuk langsung menguji otorisasi RBAC &amp; Human-in-the-Loop tanpa proses registrasi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCredentials(false)}
                className="text-xs px-2.5 py-1 rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-100"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-2.5">
              {accounts.map((acc) => {
                const isSelected = acc.id === activeAccount.id;
                return (
                  <div
                    key={acc.id}
                    className={`rounded-xl p-3.5 border transition ${
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-zinc-100">{acc.name}</div>
                        <div className="text-[11px] font-mono text-zinc-400">
                          {acc.email} • Passcode: <span className="text-indigo-300">{acc.demoPasscode}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAccount(acc);
                          setShowCredentials(false);
                        }}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                          isSelected
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                        }`}
                      >
                        {isSelected ? 'Sedang Aktif' : 'Gunakan Peran Ini'}
                      </button>
                    </div>
                    <p className="text-xs text-zinc-400 mt-2">{acc.permissionsSummary}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
