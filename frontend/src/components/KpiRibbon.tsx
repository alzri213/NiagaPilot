import { formatIdr, formatShortIdr } from '../lib/formatters';
import type { WorkspaceSummary } from '../types/niagapilot';
import { IconHitlGate, IconSlowStack, IconStockBeacon, IconVaultCash } from './NiagaIcons';

interface KpiRibbonProps {
  summary: WorkspaceSummary;
}

export function KpiRibbon({ summary }: KpiRibbonProps) {
  const hasPendingGate = summary.pendingCheckpointsCount > 0;

  return (
    <section className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
      {/* Card 1: Kas Tersedia */}
      <div className="glass-card glass-card-interactive rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between relative overflow-hidden animate-fade-slide-up">
        <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-emerald-500/10 blur-xl pointer-events-none" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-400 truncate">
            Kas Tersedia
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/30 flex items-center justify-center shrink-0">
            <IconVaultCash className="w-4 h-4 text-emerald-400" />
          </div>
        </div>
        <div className="mt-2 font-mono text-sm sm:text-xl font-bold tabular-nums text-zinc-50">
          <span className="hidden sm:inline">{formatIdr(summary.availableCashIdr)}</span>
          <span className="sm:hidden">{formatShortIdr(summary.availableCashIdr)}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] sm:text-[11px] text-zinc-400 gap-1">
          <span className="truncate">Aman belanja:</span>
          <span className="font-mono text-emerald-400 font-semibold shrink-0">
            {formatShortIdr(summary.safeProcurementBudgetIdr)}
          </span>
        </div>
      </div>

      {/* Card 2: SKU Kritis */}
      <div className="glass-card glass-card-interactive rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between relative overflow-hidden animate-fade-slide-up animate-step-delay-1">
        <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-rose-500/10 blur-xl pointer-events-none" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-400 truncate">
            SKU Kritis (&lt;3H)
          </span>
          <div className="w-8 h-8 rounded-lg bg-rose-500/15 ring-1 ring-rose-500/30 flex items-center justify-center shrink-0">
            <IconStockBeacon className="w-4 h-4 text-rose-400" />
          </div>
        </div>
        <div className="mt-2 font-mono text-sm sm:text-xl font-bold tabular-nums text-rose-400">
          {summary.criticalSkusCount} SKU Kritis
        </div>
        <div className="mt-1.5 text-[10px] sm:text-[11px] text-zinc-400 truncate">
          +{summary.lowSkusCount} SKU mendekati reorder
        </div>
      </div>

      {/* Card 3: Slow Moving */}
      <div className="glass-card glass-card-interactive rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between relative overflow-hidden animate-fade-slide-up animate-step-delay-2">
        <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-indigo-500/10 blur-xl pointer-events-none" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-400 truncate">
            Stok Slow-Moving
          </span>
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 ring-1 ring-indigo-500/30 flex items-center justify-center shrink-0">
            <IconSlowStack className="w-4 h-4 text-indigo-400" />
          </div>
        </div>
        <div className="mt-2 font-mono text-sm sm:text-xl font-bold tabular-nums text-indigo-300">
          {summary.slowMovingCount} SKU Menumpuk
        </div>
        <div className="mt-1.5 text-[10px] sm:text-[11px] text-zinc-400 truncate">
          Kandidat promo bundling
        </div>
      </div>

      {/* Card 4: HITL Checkpoint */}
      <div
        className={`rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between relative overflow-hidden border transition-all duration-300 animate-fade-slide-up animate-step-delay-3 ${
          hasPendingGate
            ? 'bg-gradient-to-b from-amber-500/15 to-amber-950/20 border-amber-500/60 animate-glow-pulse'
            : 'glass-card glass-card-interactive'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] sm:text-xs font-medium text-zinc-300 truncate">
            Gerbang HITL
          </span>
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              hasPendingGate
                ? 'bg-amber-500/20 ring-1 ring-amber-400/50'
                : 'bg-emerald-500/15 ring-1 ring-emerald-500/30'
            }`}
          >
            <IconHitlGate
              className={`w-4 h-4 ${
                hasPendingGate ? 'text-amber-300 animate-pulse' : 'text-emerald-400'
              }`}
            />
          </div>
        </div>
        <div
          className={`mt-2 font-mono text-sm sm:text-xl font-bold tabular-nums ${
            hasPendingGate ? 'text-amber-300' : 'text-emerald-400'
          }`}
        >
          {hasPendingGate
            ? `${summary.pendingCheckpointsCount} Menunggu`
            : 'Semua Gate Aman'}
        </div>
        <div className="mt-1.5 text-[10px] sm:text-[11px] text-zinc-400 truncate">
          {summary.totalAuditEvents} event Audit Log
        </div>
      </div>
    </section>
  );
}
