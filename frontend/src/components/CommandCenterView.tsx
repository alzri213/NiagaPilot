import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Edit3,
  GitBranch,
  Play,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatIdr, formatTimeWib } from '../lib/formatters';
import type {
  AgentRun,
  CreditActionPayload,
  DemoAccount,
  HitlCheckpoint,
  PromoActionPayload,
  PurchaseOrderActionPayload,
  PurchaseOrderLine,
  WorkspaceSummary,
} from '../types/niagapilot';
import { IconAgentBrain, IconGuardrailShield, IconHitlGate, IconMissionCore } from './NiagaIcons';
import { SleekDropdown } from './SleekDropdown';

interface CommandCenterViewProps {
  runs: AgentRun[];
  activeAccount: DemoAccount;
  summary: WorkspaceSummary;
  initialPromptDraft?: string;
  onConsumePromptDraft?: () => void;
  onTriggerRun: (prompt: string, presetId?: string) => Promise<AgentRun>;
  onSubmitDecision: (
    runId: string,
    checkpointId: string,
    payload: {
      decision: 'APPROVE' | 'EDIT_AND_APPROVE' | 'REJECT';
      note?: string;
      editedPayload?: Record<string, unknown>;
    }
  ) => Promise<void>;
  onNavigateTab: (tab: 'procurement' | 'audit' | 'policy') => void;
}

const MISSION_PRESETS = [
  {
    id: 'restock',
    label: '1. Audit Stok & PO Aman',
    tag: 'Procurement',
    prompt:
      'Audit stok kritis yang berisiko habis dalam 3 hari, cek kondisi kas & tagihan jatuh tempo, lalu susun draf Purchase Order paling aman.',
  },
  {
    id: 'promo',
    label: '2. Promo Clearance Stok Mati',
    tag: 'Pricing AI',
    prompt:
      'Deteksi SKU slow-moving dengan stok menumpuk, simulasikan diskon 20% yang menjaga net margin aman, lalu siapkan publikasi promo marketplace.',
  },
  {
    id: 'credit',
    label: '3. Evaluasi Kredit Reseller',
    tag: 'B2B Risk',
    prompt:
      'Evaluasi pengajuan order kredit reseller Toko Berkah Jaya berdasarkan histori bayar dan risiko piutang, lalu siapkan memo otorisasi.',
  },
  {
    id: 'crunch',
    label: '4. Adaptive Budget Crunch',
    tag: 'Re-Planning',
    prompt:
      'Restock besar semua SKU kopi sekaligus untuk persiapan lonjakan penjualan 30 hari penuh tanpa melewati safety buffer kas.',
  },
];

export function CommandCenterView({
  runs,
  activeAccount,
  summary,
  initialPromptDraft,
  onConsumePromptDraft,
  onTriggerRun,
  onSubmitDecision,
  onNavigateTab,
}: CommandCenterViewProps) {
  const [prompt, setPrompt] = useState(MISSION_PRESETS[0].prompt);
  const [selectedPreset, setSelectedPreset] = useState<string | undefined>('restock');
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [revealedCount, setRevealedCount] = useState<number>(99);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [decisionNote, setDecisionNote] = useState('');
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [poItemsDraft, setPoItemsDraft] = useState<PurchaseOrderLine[]>([]);
  const [poNotesDraft, setPoNotesDraft] = useState('');
  const [promoDiscountDraft, setPromoDiscountDraft] = useState(20);
  const [promoQuotaDraft, setPromoQuotaDraft] = useState(40);
  const [creditLimitDraft, setCreditLimitDraft] = useState(5000000);
  const [creditDepositDraft, setCreditDepositDraft] = useState(30);
  const [creditTermsDraft, setCreditTermsDraft] = useState(14);

  useEffect(() => {
    if (initialPromptDraft) {
      setPrompt(initialPromptDraft);
      setSelectedPreset(undefined);
      onConsumePromptDraft?.();
    }
  }, [initialPromptDraft, onConsumePromptDraft]);

  const activeRun = runs.find((r) => r.id === selectedRunId) || runs[0] || null;
  const activeCheckpoint: HitlCheckpoint | null = activeRun?.checkpoints[0] || null;

  useEffect(() => {
    setActionError(null);
    setIsEditing(false);
    setDecisionNote('');
    if (!activeCheckpoint) return;

    const basePayload = activeCheckpoint.finalPayload || activeCheckpoint.proposedPayload;
    if (basePayload.actionType === 'CREATE_PURCHASE_ORDER') {
      setPoItemsDraft(basePayload.items.map((i) => ({ ...i })));
      setPoNotesDraft(basePayload.notes);
    } else if (basePayload.actionType === 'PUBLISH_MARKETPLACE_PROMO') {
      setPromoDiscountDraft(basePayload.discountPct);
      setPromoQuotaDraft(basePayload.quotaUnits);
    } else if (basePayload.actionType === 'AUTHORIZE_B2B_CREDIT') {
      setCreditLimitDraft(basePayload.approvedLimitIdr);
      setCreditDepositDraft(basePayload.requireDepositPct);
      setCreditTermsDraft(basePayload.paymentTermsDays);
    }
  }, [activeCheckpoint?.id, activeCheckpoint?.status]);

  useEffect(() => {
    if (!activeRun || revealedCount >= activeRun.planSteps.length) return;
    const timer = setTimeout(() => {
      setRevealedCount((prev) => prev + 1);
    }, 240);
    return () => clearTimeout(timer);
  }, [activeRun, revealedCount]);

  async function handleRunMission() {
    if (!prompt.trim() || isRunning) return;
    setActionError(null);
    setIsRunning(true);
    try {
      const created = await onTriggerRun(prompt.trim(), selectedPreset);
      setSelectedRunId(created.id);
      setRevealedCount(1);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menjalankan misi agen.');
    } finally {
      setIsRunning(false);
    }
  }

  async function handleDecision(decision: 'APPROVE' | 'EDIT_AND_APPROVE' | 'REJECT') {
    if (!activeRun || !activeCheckpoint || isSubmittingDecision) return;
    setActionError(null);
    setIsSubmittingDecision(true);

    try {
      let editedPayload: Record<string, unknown> | undefined;
      if (decision === 'EDIT_AND_APPROVE') {
        const base = activeCheckpoint.proposedPayload;
        if (base.actionType === 'CREATE_PURCHASE_ORDER') {
          const recalculated = poItemsDraft.map((item) => ({
            ...item,
            qty: Math.max(0, item.qty),
            subtotalIdr: Math.max(0, item.qty) * item.unitPriceIdr,
          }));
          editedPayload = {
            ...base,
            items: recalculated,
            totalIdr: recalculated.reduce((s, i) => s + i.subtotalIdr, 0),
            notes: poNotesDraft,
          };
        } else if (base.actionType === 'PUBLISH_MARKETPLACE_PROMO') {
          editedPayload = {
            ...base,
            discountPct: promoDiscountDraft,
            quotaUnits: promoQuotaDraft,
          };
        } else if (base.actionType === 'AUTHORIZE_B2B_CREDIT') {
          editedPayload = {
            ...base,
            approvedLimitIdr: creditLimitDraft,
            requireDepositPct: creditDepositDraft,
            paymentTermsDays: creditTermsDraft,
          };
        }
      }

      await onSubmitDecision(activeRun.id, activeCheckpoint.id, {
        decision,
        note: decisionNote.trim() || undefined,
        editedPayload,
      });
      setIsEditing(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memproses keputusan HITL.');
    } finally {
      setIsSubmittingDecision(false);
    }
  }

  const isViewer = activeAccount.role === 'auditor_viewer';
  const needsOwnerEscalation =
    activeCheckpoint?.requiredRole === 'owner_approver' && activeAccount.role !== 'owner_approver';

  const draftPoTotal = poItemsDraft.reduce((s, i) => s + Math.max(0, i.qty) * i.unitPriceIdr, 0);
  const poHasChanges =
    activeCheckpoint?.proposedPayload.actionType === 'CREATE_PURCHASE_ORDER' &&
    (draftPoTotal !== activeCheckpoint.proposedPayload.totalIdr ||
      poNotesDraft !== activeCheckpoint.proposedPayload.notes);

  const promoHasChanges =
    activeCheckpoint?.proposedPayload.actionType === 'PUBLISH_MARKETPLACE_PROMO' &&
    (promoDiscountDraft !== activeCheckpoint.proposedPayload.discountPct ||
      promoQuotaDraft !== activeCheckpoint.proposedPayload.quotaUnits);

  const creditHasChanges =
    activeCheckpoint?.proposedPayload.actionType === 'AUTHORIZE_B2B_CREDIT' &&
    (creditLimitDraft !== activeCheckpoint.proposedPayload.approvedLimitIdr ||
      creditDepositDraft !== activeCheckpoint.proposedPayload.requireDepositPct ||
      creditTermsDraft !== activeCheckpoint.proposedPayload.paymentTermsDays);

  const hasHumanEdits = isEditing && (poHasChanges || promoHasChanges || creditHasChanges);

  return (
    <div className="space-y-4">
      {/* Mission Command Launcher */}
      <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3.5 relative z-20">
        <div className="pointer-events-none absolute inset-0 rounded-2xl overflow-hidden">
          <div className="absolute -top-24 right-10 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 relative z-30">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-50 flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-indigo-500/15 ring-1 ring-indigo-500/30 flex items-center justify-center shrink-0">
                <IconAgentBrain className="w-4 h-4 text-indigo-400" />
              </span>
              Mission Command Console (Reasoning &amp; Task Decomposition)
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Pilih skenario misi atau tulis instruksi bebas. Agen memecah tugas, mengeksekusi tool nyata, dan berhenti di Checkpoint HITL sebelum perubahan permanen.
            </p>
          </div>
          {runs.length > 1 && (
            <SleekDropdown
              ariaLabel="Pilih riwayat run"
              value={activeRun?.id || ''}
              align="right"
              className="w-full sm:w-72"
              menuWidthClass="w-full sm:w-80"
              options={runs.map((r) => ({
                value: r.id,
                label: r.missionTitle,
                subtitle: `${r.id} • ${formatTimeWib(r.createdAt)} WIB`,
                badge: r.status.toUpperCase(),
                dotColor:
                  r.status === 'awaiting_approval'
                    ? 'amber'
                    : r.status === 'completed'
                      ? 'emerald'
                      : 'rose',
              }))}
              onChange={(runId) => {
                setSelectedRunId(runId);
                setRevealedCount(99);
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {MISSION_PRESETS.map((preset) => {
            const active = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedPreset(preset.id);
                  setPrompt(preset.prompt);
                }}
                className={`group text-left p-3 rounded-xl border transition-all duration-200 ${
                  active
                    ? 'border-indigo-500/60 bg-gradient-to-br from-indigo-500/15 to-indigo-950/30 text-zinc-50 shadow-md shadow-indigo-500/10'
                    : 'border-white/[0.07] bg-zinc-900/60 text-zinc-300 hover:border-white/[0.16] hover:bg-zinc-900/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate">{preset.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                      active
                        ? 'bg-indigo-500/25 text-indigo-200'
                        : 'bg-zinc-800/90 text-zinc-400 group-hover:text-zinc-200'
                    }`}
                  >
                    {preset.tag}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              setSelectedPreset(undefined);
            }}
            placeholder="Contoh: Cek stok Arabika Gayo dan buat PO maksimal Rp 2 juta dengan tetap jaga buffer kas..."
            className="flex-1 rounded-xl bg-zinc-950/90 border border-white/[0.08] focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 resize-none transition"
          />
          <button
            type="button"
            disabled={isRunning || isViewer}
            onClick={() => void handleRunMission()}
            className="relative overflow-hidden sm:w-48 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-500 text-zinc-950 font-bold text-xs sm:text-sm hover:brightness-110 active:scale-[0.98] disabled:opacity-50 transition-all shadow-lg shadow-emerald-500/25"
          >
            <span className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 animate-shimmer-sweep pointer-events-none" />
            <Play className={`w-4 h-4 fill-current ${isRunning ? 'animate-spin' : ''}`} />
            <span>{isRunning ? 'Memproses...' : 'Jalankan Agen'}</span>
          </button>
        </div>

        {isViewer && (
          <p className="text-xs text-rose-400 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            Mode Auditor (Read-Only) aktif. Ganti peran di pojok kanan atas untuk menjalankan agen.
          </p>
        )}

        {actionError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 flex items-center gap-2 animate-fade-slide-up">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
      </section>

      {/* Main Split: Execution Trace (Left) + HITL Gate (Right) */}
      {!activeRun ? (
        <section className="glass-card rounded-2xl border-dashed p-8 sm:p-10 text-center space-y-3 animate-fade-slide-up">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mx-auto">
            <IconMissionCore className="w-6 h-6 text-indigo-400" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-zinc-100">
            Siap Menjalankan Orkestrasi Agen &amp; Human-in-the-Loop
          </h3>
          <p className="text-xs text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Klik tombol <strong className="text-emerald-400">Jalankan Agen</strong> di atas untuk melihat bagaimana NiagaPilot memecah instruksi menjadi sub-tugas, memanggil kueri database &amp; API kalkulator secara transparan, lalu berhenti di Gerbang Persetujuan Manusia.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Connected Task Decomposition DAG & Tool Calling Inspector */}
          <section className="xl:col-span-6 glass-card rounded-2xl p-4 sm:p-5 space-y-4 animate-fade-slide-up">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-white/[0.07]">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                    {activeRun.id}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400">
                    Engine: {activeRun.engineMode.toUpperCase()}
                  </span>
                  {activeRun.adaptiveReplanned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/40">
                      <GitBranch className="w-3 h-3" />
                      Adaptive Re-planned
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-50 mt-2">
                  {activeRun.missionTitle}
                </h3>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  {activeRun.reasoningSummary}
                </p>
              </div>
              <span
                className={`text-[10px] sm:text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full border shrink-0 ${
                  activeRun.status === 'awaiting_approval'
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300 animate-pulse'
                    : activeRun.status === 'completed'
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                }`}
              >
                {activeRun.status.toUpperCase()}
              </span>
            </div>

            {/* Connected DAG Steps */}
            <div className="relative space-y-3">
              {activeRun.planSteps.map((step, idx) => {
                const isRevealed = idx < revealedCount;
                const isExpanded = Boolean(expandedSteps[step.id]);
                const isWaiting = step.status === 'waiting_approval';
                const isRejected = step.status === 'rejected';
                const isDone = step.status === 'completed';
                const isLast = idx === activeRun.planSteps.length - 1;

                return (
                  <div key={step.id} className="relative pl-8">
                    {/* Vertical DAG Connector Line */}
                    {!isLast && (
                      <div
                        className={`absolute left-[11px] top-7 -bottom-4 w-0.5 transition-colors duration-300 ${
                          isDone ? 'bg-emerald-500/40' : 'bg-zinc-800'
                        }`}
                      />
                    )}

                    {/* Node Circle */}
                    <div
                      className={`absolute left-0 top-3.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold z-10 transition-all duration-300 ${
                        !isRevealed
                          ? 'bg-zinc-900 border border-zinc-700 text-zinc-500'
                          : isWaiting
                            ? 'bg-amber-500/20 text-amber-300 border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.5)] animate-pulse'
                            : isRejected
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/60'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-3 h-3" />
                      ) : isRejected ? (
                        <X className="w-3 h-3" />
                      ) : (
                        step.order
                      )}
                    </div>

                    {/* Step Card */}
                    <div
                      className={`rounded-xl border p-3.5 transition-all duration-300 ${
                        !isRevealed
                          ? 'opacity-35 border-zinc-800/60 bg-zinc-950/40'
                          : isWaiting
                            ? 'border-amber-500/60 bg-gradient-to-br from-amber-500/10 to-zinc-900/80 shadow-lg shadow-amber-500/10 animate-fade-slide-up'
                            : isRejected
                              ? 'border-rose-500/40 bg-rose-500/5 animate-fade-slide-up'
                              : 'border-white/[0.07] bg-zinc-900/65 hover:border-white/[0.14] animate-fade-slide-up'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-zinc-100">{step.title}</div>
                          <div className="text-[11px] text-zinc-400 mt-0.5">{step.description}</div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-1 shrink-0">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-zinc-950/90 border border-zinc-800 text-indigo-300">
                            {step.toolName}
                          </span>
                          {step.durationMs !== undefined && isRevealed && (
                            <span className="text-[10px] font-mono text-zinc-500">
                              {step.durationMs}ms
                            </span>
                          )}
                        </div>
                      </div>

                      {isRevealed && step.outputSummary && (
                        <div className="mt-2.5 space-y-2 pt-2 border-t border-white/[0.05]">
                          <p
                            className={`text-xs leading-relaxed ${
                              isWaiting
                                ? 'text-amber-200 font-medium'
                                : isRejected
                                  ? 'text-rose-300'
                                  : 'text-zinc-300'
                            }`}
                          >
                            {step.outputSummary}
                          </p>

                          {step.adaptiveNote && (
                            <div className="text-[11px] rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 text-amber-200">
                              <strong>Adaptive Re-plan:</strong> {step.adaptiveNote}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSteps((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                            Inspect Tool Payload (Input &amp; Output JSON)
                          </button>

                          {isExpanded && (
                            <div className="grid grid-cols-1 gap-2 text-[11px] font-mono animate-fade-in">
                              <div className="rounded-lg bg-zinc-950/95 border border-zinc-800 p-2.5 overflow-x-auto">
                                <div className="text-zinc-500 mb-1">INPUT ({step.inputSummary})</div>
                                <pre className="text-indigo-200 whitespace-pre-wrap break-all">
                                  {JSON.stringify(step.rawInput, null, 2)}
                                </pre>
                              </div>
                              {step.rawOutput && (
                                <div className="rounded-lg bg-zinc-950/95 border border-zinc-800 p-2.5 overflow-x-auto">
                                  <div className="text-zinc-500 mb-1">OUTPUT</div>
                                  <pre className="text-emerald-200 whitespace-pre-wrap break-all">
                                    {JSON.stringify(step.rawOutput, null, 2)}
                                  </pre>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right: HITL Approval Gate Panel */}
          <section className="xl:col-span-6 space-y-4 animate-fade-slide-up animate-step-delay-1">
            {activeCheckpoint && (
              <div
                className={`rounded-2xl border-2 p-4 sm:p-5 space-y-4 relative overflow-hidden transition-all duration-300 ${
                  activeCheckpoint.status === 'PENDING_APPROVAL'
                    ? 'border-amber-500/70 bg-gradient-to-b from-[#1A1610] to-[#111012] animate-glow-pulse'
                    : activeCheckpoint.status === 'REJECTED'
                      ? 'border-rose-500/40 bg-gradient-to-b from-[#191115] to-[#111014]'
                      : 'border-emerald-500/50 bg-gradient-to-b from-[#101A16] to-[#101216]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-white/[0.08]">
                  <div>
                    <div className="flex items-center gap-2">
                      {activeCheckpoint.status === 'PENDING_APPROVAL' ? (
                        <IconHitlGate className="w-4 h-4 text-amber-400 animate-pulse" />
                      ) : activeCheckpoint.status === 'REJECTED' ? (
                        <X className="w-4 h-4 text-rose-400" />
                      ) : (
                        <IconGuardrailShield className="w-4 h-4 text-emerald-400" />
                      )}
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          activeCheckpoint.status === 'PENDING_APPROVAL'
                            ? 'text-amber-400'
                            : activeCheckpoint.status === 'REJECTED'
                              ? 'text-rose-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        Human-in-the-Loop Gate • {activeCheckpoint.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-zinc-50 mt-1">
                      {activeCheckpoint.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-zinc-200">
                      Risk: {activeCheckpoint.riskLevel}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-indigo-300">
                      Min Role: {activeCheckpoint.requiredRole}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed">{activeCheckpoint.rationale}</p>

                {/* Financial Impact Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl bg-zinc-950/90 border border-white/[0.07] p-3">
                  <div>
                    <div className="text-[11px] text-zinc-500">Kas Saat Ini</div>
                    <div className="text-xs sm:text-sm font-mono font-bold text-zinc-200 mt-0.5">
                      {formatIdr(activeCheckpoint.financialImpact.cashBeforeIdr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-zinc-500">Dampak Transaksi</div>
                    <div
                      className={`text-xs sm:text-sm font-mono font-bold mt-0.5 ${
                        activeCheckpoint.financialImpact.deltaIdr < 0
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {activeCheckpoint.proposedPayload.actionType === 'CREATE_PURCHASE_ORDER' &&
                      isEditing
                        ? formatIdr(-draftPoTotal)
                        : formatIdr(activeCheckpoint.financialImpact.deltaIdr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-zinc-500">Proyeksi Kas Akhir</div>
                    <div className="text-xs sm:text-sm font-mono font-bold text-emerald-400 mt-0.5">
                      {activeCheckpoint.proposedPayload.actionType === 'CREATE_PURCHASE_ORDER' &&
                      isEditing
                        ? formatIdr(activeCheckpoint.financialImpact.cashBeforeIdr - draftPoTotal)
                        : formatIdr(activeCheckpoint.financialImpact.cashAfterIdr)}
                    </div>
                  </div>
                </div>

                {/* Action Payload Viewer / Interactive Editor */}
                <div className="rounded-xl bg-zinc-950/80 border border-white/[0.07] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-200">
                      Parameter Aksi Kritis
                    </span>
                    {activeCheckpoint.status === 'PENDING_APPROVAL' && !isViewer && (
                      <button
                        type="button"
                        onClick={() => setIsEditing((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border transition ${
                          isEditing
                            ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:text-zinc-100'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isEditing ? 'Mode Edit Aktif' : 'Edit / Revisi Parameter'}</span>
                      </button>
                    )}
                  </div>

                  {activeCheckpoint.proposedPayload.actionType === 'CREATE_PURCHASE_ORDER' && (
                    <POCheckpointEditor
                      payload={
                        (activeCheckpoint.finalPayload ||
                          activeCheckpoint.proposedPayload) as PurchaseOrderActionPayload
                      }
                      isEditing={isEditing}
                      poItemsDraft={poItemsDraft}
                      poNotesDraft={poNotesDraft}
                      onChangeItemQty={(idx, qty) => {
                        setPoItemsDraft((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  qty: Math.max(0, qty),
                                  subtotalIdr: Math.max(0, qty) * item.unitPriceIdr,
                                }
                              : item
                          )
                        );
                      }}
                      onChangeNotes={setPoNotesDraft}
                      draftTotal={draftPoTotal}
                    />
                  )}

                  {activeCheckpoint.proposedPayload.actionType === 'PUBLISH_MARKETPLACE_PROMO' && (
                    <PromoCheckpointEditor
                      payload={
                        (activeCheckpoint.finalPayload ||
                          activeCheckpoint.proposedPayload) as PromoActionPayload
                      }
                      isEditing={isEditing}
                      discountDraft={promoDiscountDraft}
                      quotaDraft={promoQuotaDraft}
                      onChangeDiscount={setPromoDiscountDraft}
                      onChangeQuota={setPromoQuotaDraft}
                    />
                  )}

                  {activeCheckpoint.proposedPayload.actionType === 'AUTHORIZE_B2B_CREDIT' && (
                    <CreditCheckpointEditor
                      payload={
                        (activeCheckpoint.finalPayload ||
                          activeCheckpoint.proposedPayload) as CreditActionPayload
                      }
                      isEditing={isEditing}
                      limitDraft={creditLimitDraft}
                      depositDraft={creditDepositDraft}
                      termsDraft={creditTermsDraft}
                      onChangeLimit={setCreditLimitDraft}
                      onChangeDeposit={setCreditDepositDraft}
                      onChangeTerms={setCreditTermsDraft}
                    />
                  )}
                </div>

                {activeCheckpoint.diffSummary.length > 0 && (
                  <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/30 p-3 space-y-1.5 animate-fade-in">
                    <div className="text-xs font-bold text-indigo-300">
                      Diff Perubahan oleh Manusia:
                    </div>
                    {activeCheckpoint.diffSummary.map((d, idx) => (
                      <div key={idx} className="text-xs font-mono flex flex-wrap items-center gap-2">
                        <span className="text-zinc-400">{d.field}:</span>
                        <span className="text-rose-300 line-through">{String(d.before)}</span>
                        <span className="text-zinc-500">→</span>
                        <span className="text-emerald-300 font-bold">{String(d.after)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {activeCheckpoint.status === 'PENDING_APPROVAL' ? (
                  <div className="space-y-3 pt-1">
                    {needsOwnerEscalation && (
                      <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <strong>Eskalasi RBAC Wajib:</strong> Peran aktif Anda ({activeAccount.roleLabel}) tidak memiliki otorisasi di atas batas {formatIdr(summary.minCashBufferIdr > 0 ? 1500000 : 0)}. Ganti ke peran <strong>Pemilik Usaha</strong> di bar atas untuk menyetujui.
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('policy')}
                          className="shrink-0 underline text-rose-300 font-semibold"
                        >
                          Lihat Matriks RBAC
                        </button>
                      </div>
                    )}

                    <input
                      type="text"
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="Catatan keputusan / alasan penolakan (opsional untuk Approve, disarankan untuk Reject)..."
                      className="w-full rounded-xl bg-zinc-950 border border-white/[0.08] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
                    />

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <button
                        type="button"
                        disabled={isSubmittingDecision || isViewer}
                        onClick={() =>
                          void handleDecision(hasHumanEdits ? 'EDIT_AND_APPROVE' : 'APPROVE')
                        }
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-bold text-xs hover:brightness-110 active:scale-[0.98] disabled:opacity-50 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {isSubmittingDecision
                            ? 'Mengeksekusi...'
                            : hasHumanEdits
                              ? 'Simpan Revisi & Approve'
                              : 'Approve & Eksekusi Permanen'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isSubmittingDecision || isViewer}
                        onClick={() => void handleDecision('REJECT')}
                        className="px-4 py-2.5 rounded-xl border border-rose-500/60 text-rose-300 font-semibold text-xs hover:bg-rose-500/15 active:scale-[0.98] disabled:opacity-50 transition-all inline-flex items-center justify-center gap-1.5"
                      >
                        <X className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-zinc-950/90 border border-white/[0.08] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="text-zinc-300">
                        Diputuskan oleh <strong>{activeCheckpoint.decisionBy}</strong> ({activeCheckpoint.decisionByRole}) pada{' '}
                        <span className="font-mono">{activeCheckpoint.decidedAt ? formatTimeWib(activeCheckpoint.decidedAt) : '-'}</span>
                      </div>
                      {activeCheckpoint.decisionNote && (
                        <div className="text-zinc-400">Catatan: &ldquo;{activeCheckpoint.decisionNote}&rdquo;</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigateTab('procurement')}
                        className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium"
                      >
                        Lihat Dokumen
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('audit')}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 font-medium"
                      >
                        Lihat Webhook &amp; Audit
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function POCheckpointEditor({
  payload,
  isEditing,
  poItemsDraft,
  poNotesDraft,
  onChangeItemQty,
  onChangeNotes,
  draftTotal,
}: {
  payload: PurchaseOrderActionPayload;
  isEditing: boolean;
  poItemsDraft: PurchaseOrderLine[];
  poNotesDraft: string;
  onChangeItemQty: (idx: number, qty: number) => void;
  onChangeNotes: (notes: string) => void;
  draftTotal: number;
}) {
  const displayItems = isEditing ? poItemsDraft : payload.items;
  const displayTotal = isEditing ? draftTotal : payload.totalIdr;

  return (
    <div className="space-y-2.5">
      <div className="text-xs text-zinc-400">
        Supplier: <strong className="text-zinc-200">{payload.supplierName}</strong>
      </div>
      <div className="space-y-2">
        {displayItems.map((item, idx) => (
          <div
            key={item.sku}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-900/80 border border-white/[0.06] px-3 py-2 text-xs"
          >
            <div className="min-w-0">
              <div className="font-semibold text-zinc-100">{item.name}</div>
              <div className="font-mono text-[11px] text-zinc-500">
                {item.sku} • {formatIdr(item.unitPriceIdr)}/unit
              </div>
            </div>
            <div className="flex items-center gap-3 ml-auto">
              {isEditing ? (
                <label className="flex items-center gap-1.5">
                  <span className="text-zinc-400">Qty:</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={item.qty}
                    onChange={(e) => onChangeItemQty(idx, Number(e.target.value))}
                    className="w-20 font-mono text-right px-2 py-1 rounded bg-zinc-950 border border-indigo-500/60 text-zinc-100"
                  />
                </label>
              ) : (
                <span className="font-mono text-zinc-300">{item.qty} pcs</span>
              )}
              <span className="font-mono font-bold text-emerald-300 w-24 sm:w-28 text-right">
                {formatIdr(item.subtotalIdr)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {isEditing ? (
        <input
          type="text"
          value={poNotesDraft}
          onChange={(e) => onChangeNotes(e.target.value)}
          className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-100"
          placeholder="Catatan pengiriman untuk supplier..."
        />
      ) : (
        <div className="text-xs text-zinc-400">Catatan: {payload.notes}</div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-white/[0.07] text-xs">
        <span className="text-zinc-400">Total Purchase Order</span>
        <span className="font-mono text-sm font-bold text-amber-300">{formatIdr(displayTotal)}</span>
      </div>
    </div>
  );
}

function PromoCheckpointEditor({
  payload,
  isEditing,
  discountDraft,
  quotaDraft,
  onChangeDiscount,
  onChangeQuota,
}: {
  payload: PromoActionPayload;
  isEditing: boolean;
  discountDraft: number;
  quotaDraft: number;
  onChangeDiscount: (val: number) => void;
  onChangeQuota: (val: number) => void;
}) {
  const activeDiscount = isEditing ? discountDraft : payload.discountPct;
  const activeQuota = isEditing ? quotaDraft : payload.quotaUnits;

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-300">
        <span>Kanal: <strong>{payload.channels.join(' & ')}</strong></span>
        <span className="font-mono text-emerald-300">
          Est. Net Margin: {payload.avgNetMarginPct}%
        </span>
      </div>

      {isEditing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-900/80 border border-indigo-500/40 rounded-lg p-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Diskon Promo ({activeDiscount}%)</span>
            <input
              type="range"
              min={5}
              max={40}
              value={activeDiscount}
              onChange={(e) => onChangeDiscount(Number(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Kuota Unit Promo</span>
            <input
              type="number"
              min={5}
              max={200}
              value={activeQuota}
              onChange={(e) => onChangeQuota(Number(e.target.value))}
              className="w-full font-mono px-2.5 py-1 rounded bg-zinc-950 border border-zinc-700 text-zinc-100"
            />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-zinc-900/70 p-2.5">
          <div>Diskon: <strong className="font-mono text-amber-300">{activeDiscount}% OFF</strong></div>
          <div>Kuota Unit: <strong className="font-mono text-zinc-100">{activeQuota} pcs</strong></div>
        </div>
      )}

      <div className="space-y-1.5">
        {payload.items.map((item) => {
          const calcPrice = Math.round((item.originalPriceIdr * (100 - activeDiscount)) / 100 / 500) * 500;
          const calcMargin = Number((((calcPrice - item.unitCostIdr) / calcPrice) * 100).toFixed(1));
          return (
            <div key={item.sku} className="flex flex-wrap items-center justify-between gap-2 bg-zinc-900/50 rounded-lg px-3 py-2">
              <div>
                <div className="font-medium text-zinc-100">{item.name}</div>
                <div className="text-[11px] font-mono text-zinc-500">
                  Normal {formatIdr(item.originalPriceIdr)} → Promo {formatIdr(calcPrice)}
                </div>
              </div>
              <span className={`font-mono font-bold ${calcMargin < 15 ? 'text-rose-400' : 'text-emerald-400'}`}>
                Margin {calcMargin}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CreditCheckpointEditor({
  payload,
  isEditing,
  limitDraft,
  depositDraft,
  termsDraft,
  onChangeLimit,
  onChangeDeposit,
  onChangeTerms,
}: {
  payload: CreditActionPayload;
  isEditing: boolean;
  limitDraft: number;
  depositDraft: number;
  termsDraft: number;
  onChangeLimit: (val: number) => void;
  onChangeDeposit: (val: number) => void;
  onChangeTerms: (val: number) => void;
}) {
  return (
    <div className="space-y-3 text-xs">
      <div className="text-zinc-300">
        Reseller: <strong className="text-zinc-100">{payload.resellerName}</strong>
      </div>

      {isEditing ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-zinc-900/80 border border-indigo-500/40 rounded-lg p-3">
          <label className="space-y-1">
            <span className="text-zinc-400">Limit Kredit (Rp)</span>
            <input
              type="number"
              step={100000}
              min={500000}
              value={limitDraft}
              onChange={(e) => onChangeLimit(Number(e.target.value))}
              className="w-full font-mono px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-zinc-100"
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Wajib DP (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={depositDraft}
              onChange={(e) => onChangeDeposit(Number(e.target.value))}
              className="w-full font-mono px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-zinc-100"
            />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Termin (Hari)</span>
            <input
              type="number"
              min={3}
              max={45}
              value={termsDraft}
              onChange={(e) => onChangeTerms(Number(e.target.value))}
              className="w-full font-mono px-2 py-1 rounded bg-zinc-950 border border-zinc-700 text-zinc-100"
            />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg bg-zinc-900/70 p-2.5 font-mono">
          <div>
            <div className="text-[10px] text-zinc-500">Limit Disetujui</div>
            <div className="text-zinc-100 font-bold">{formatIdr(payload.approvedLimitIdr)}</div>
          </div>
          <div>
            <div className="text-[10px] text-zinc-500">Wajib DP</div>
            <div className="text-amber-300 font-bold">{payload.requireDepositPct}%</div>
          </div>
          <div>
            <div className="text-[10px] text-zinc-500">Termin Tempo</div>
            <div className="text-indigo-300 font-bold">Net-{payload.paymentTermsDays}</div>
          </div>
        </div>
      )}

      <p className="text-zinc-400">{payload.riskNotes}</p>
    </div>
  );
}
