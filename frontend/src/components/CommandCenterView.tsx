import {
  AlertCircle, ArrowRight, Calculator, Check, ChevronRight, ClipboardCheck,
  Clock3, CreditCard, PackageSearch, Pencil, Percent, X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatDateTimeWib, formatIdr } from '../lib/formatters';
import { CashForecast } from './AnalyticsForecastView';
import { StockTable } from './InventoryOmnichannelView';
import type {
  AgentRun,
  CreditActionPayload,
  DemoAccount,
  HitlCheckpoint,
  PromoActionPayload,
  PurchaseOrderActionPayload,
  PurchaseOrderLine,
  SkuItem,
  WorkspaceSummary,
} from '../types/niagapilot';

interface CommandCenterViewProps {
  inventory: SkuItem[];
  runs: AgentRun[];
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  activeAccount: DemoAccount;
  summary: WorkspaceSummary;
  initialPromptDraft?: string;
  onConsumePromptDraft?: () => void;
  onTriggerRun: (prompt: string, presetId?: string) => Promise<void>;
  onSubmitDecision: (
    runId: string,
    checkpointId: string,
    payload: {
      decision: 'APPROVE' | 'EDIT_AND_APPROVE' | 'REJECT';
      note?: string;
      editedPayload?: Record<string, unknown>;
    }
  ) => Promise<void>;
  onNavigateTab: (tab: 'inventory' | 'analytics' | 'procurement' | 'audit' | 'policy') => void;
}

const MISSION_PRESETS = [
  {
    id: 'restock', label: 'Cek stok', icon: PackageSearch,
    prompt: 'Periksa stok yang berisiko habis dalam 3 hari. Siapkan pesanan pembelian sesuai kas dan tagihan toko.',
  },
  {
    id: 'promo', label: 'Buat promo', icon: Percent,
    prompt: 'Cari produk yang lambat terjual. Hitung margin setelah diskon 20% dan siapkan promo.',
  },
  {
    id: 'credit', label: 'Kredit reseller', icon: CreditCard,
    prompt: 'Tinjau pengajuan kredit Toko Berkah Jaya berdasarkan riwayat pembayaran dan kas toko.',
  },
  {
    id: 'crunch', label: 'Belanja hemat', icon: Calculator,
    prompt: 'Siapkan stok semua produk kopi untuk lonjakan penjualan selama 30 hari. Jaga batas aman kas.',
  },
];

const decisionLabels = {
  PENDING_APPROVAL: 'Menunggu persetujuan',
  EDITED_AND_APPROVED: 'Disetujui dengan revisi',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
};

const actionLabels = {
  CREATE_PURCHASE_ORDER: 'pembelian',
  PUBLISH_MARKETPLACE_PROMO: 'promo',
  AUTHORIZE_B2B_CREDIT: 'kredit',
};

const stepLabels: Record<string, string> = {
  query_inventory_health: 'Memeriksa persediaan',
  query_cashflow_and_payables: 'Menghitung kas dan tagihan',
  fetch_supplier_catalog: 'Memeriksa harga pemasok',
  simulate_promo_margin: 'Menghitung margin promo',
  evaluate_reseller_credit: 'Menilai riwayat pembayaran',
  generate_po_or_promo_document: 'Menyiapkan dokumen',
  dispatch_critical_action: 'Keputusan dan pelaksanaan',
};

function RunSteps({ run }: { run: AgentRun }) {
  return (
    <section className="panel panel-pad space-y-4">
      <div className="section-heading">
        <h2>Langkah kerja AI</h2>
        <span className="tag">{run.engineMode === 'deterministic' ? 'Mode demo' : run.engineMode}</span>
      </div>
      <p className="text-sm leading-relaxed break-words">{run.prompt}</p>
      {run.adaptiveReplanned && <p className="rounded-lg warning p-3 text-sm">Jumlah pembelian disesuaikan dengan anggaran.</p>}
      <ol>
        {run.planSteps.map((step) => (
          <li key={step.id} className="relative flex gap-3 pb-4 last:pb-0">
            <span className={`mt-1 flex size-7 shrink-0 items-center justify-center rounded-full ${step.status === 'completed' ? 'positive' : step.status === 'rejected' ? 'negative' : 'warning'}`}>
              {step.status === 'completed' ? <Check size={16} /> : step.status === 'rejected' ? <X size={16} /> : <Clock3 size={16} />}
            </span>
            <details className="min-w-0 flex-1 group">
              <summary className="flex items-center gap-2 justify-between cursor-pointer list-none py-2 text-sm font-semibold">
                {stepLabels[step.toolName] ?? step.title}
                <ChevronRight size={16} className="shrink-0 text-muted group-open:rotate-90" />
              </summary>
              <div className="space-y-2 text-sm [overflow-wrap:anywhere]">
                <p>{step.outputSummary || step.description}</p>
                {step.adaptiveNote && <p className="text-warning">{step.adaptiveNote}</p>}
                <p className="muted">{step.toolName} {step.durationMs != null && `· ${step.durationMs} ms`}</p>
                <p className="font-semibold">Data masukan</p>
                <pre>{JSON.stringify(step.rawInput, null, 2)}</pre>
                {step.rawOutput && <><p className="font-semibold">Hasil</p><pre>{JSON.stringify(step.rawOutput, null, 2)}</pre></>}
              </div>
            </details>
          </li>
        ))}
      </ol>
      <details className="text-sm border-t pt-3">
        <summary className="cursor-pointer text-brand font-semibold py-2">Dasar rekomendasi</summary>
        <p className="muted break-words">{run.reasoningSummary}</p>
        <p className="muted mt-2">{run.id} · {formatDateTimeWib(run.createdAt)} WIB</p>
      </details>
    </section>
  );
}

export function CommandCenterView({
  runs, inventory, selectedRunId, onSelectRun,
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
  const [isRunning, setIsRunning] = useState(false);
  const promptField = useRef<HTMLTextAreaElement>(null);
  const decisionPanel = useRef<HTMLDivElement>(null);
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

  function prepareTask(instruction: string) {
    setPrompt(instruction);
    setSelectedPreset(undefined);
    promptField.current?.focus({ preventScroll: true });
    promptField.current?.scrollIntoView({ block: 'center' });
  }

  useEffect(() => {
    if (initialPromptDraft) {
      prepareTask(initialPromptDraft);
      onConsumePromptDraft?.();
    }
  }, [initialPromptDraft, onConsumePromptDraft]);

  const activeRun = runs.find((r) => r.id === selectedRunId) ??
    runs.find((run) => run.status === 'awaiting_approval') ?? runs[0];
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
  const [taskError, setTaskError] = useState<string | null>(null);
  async function handleRunMission() {
    if (!prompt.trim() || isRunning) return;
    setTaskError(null);
    setIsRunning(true);
    try {
      await onTriggerRun(prompt.trim(), selectedPreset);
      requestAnimationFrame(() => decisionPanel.current?.scrollIntoView({ block: 'start' }));
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'Tugas gagal dijalankan.');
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
      setActionError(err instanceof Error ? err.message : 'Gagal menyimpan keputusan.');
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
    (poItemsDraft.some((item, index) => item.qty !== (activeCheckpoint.proposedPayload as PurchaseOrderActionPayload).items[index].qty) ||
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
  const payload = activeCheckpoint?.finalPayload ?? activeCheckpoint?.proposedPayload;
  const pending = activeCheckpoint?.status === 'PENDING_APPROVAL';
  const purchasing = payload?.actionType === 'CREATE_PURCHASE_ORDER';
  const purchaseTotal = purchasing ? (isEditing ? draftPoTotal : payload.totalIdr) : 0;
  const emptyPurchase = purchasing && purchaseTotal <= 0;
  const before = pending ? summary.availableCashIdr : activeCheckpoint?.financialImpact.cashBeforeIdr ?? 0;
  const afterBills = before - purchaseTotal - summary.pendingPayablesIdr;
  const remaining = afterBills - summary.minCashBufferIdr;
  const priorityStock = inventory.filter((item) => ['CRITICAL', 'LOW'].includes(item.healthStatus))
    .sort((a, b) => a.daysUntilStockout - b.daysUntilStockout);

  return (
    <>
      {activeRun && activeCheckpoint && payload && (
        <div ref={decisionPanel} className="scroll-mt-24 space-y-4">
          {runs.length > 1 && (
            <label className="flex items-center flex-wrap gap-3 text-sm font-semibold">
              Pilih tugas
              <select className="field sm:max-w-lg" value={activeRun.id}
                onChange={(e) => onSelectRun(e.target.value)}>
                {runs.map((run) => (
                  <option key={run.id} value={run.id}>
                    {run.checkpoints[0] && decisionLabels[run.checkpoints[0].status]} · {run.missionTitle} · {formatDateTimeWib(run.createdAt)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="grid xl:grid-cols-[1.3fr_1fr] gap-5 items-start">
            <section className="panel panel-pad space-y-4">
              <div className="section-heading">
                <h2>Usulan {actionLabels[payload.actionType]}</h2>
                <span className={`tag ${pending ? 'warning' : activeCheckpoint.status === 'REJECTED' ? 'negative' : 'positive'}`}>
                  {decisionLabels[activeCheckpoint.status]}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold break-words">{activeCheckpoint.title}</p>
                <details className="muted mt-1">
                  <summary className="cursor-pointer">Risiko {activeCheckpoint.riskLevel === 'HIGH' ? 'tinggi' : 'sedang'} ·
                    {activeCheckpoint.requiredRole === 'owner_approver' ? ' Persetujuan pemilik' : ' Persetujuan manajer atau pemilik'}
                  </summary>
                  <p className="mt-2">{activeCheckpoint.rationale}</p>
                </details>
              </div>
              {purchasing && !pending && (
                <p className="muted">Simulasi memakai tagihan dan batas aman kas saat ini.</p>
              )}
              {purchasing ? (
                <dl className="rounded-lg bg-subtle p-4 space-y-2">
                  <div className="cash-line"><dt>Kas sebelum pembelian</dt><dd>{formatIdr(before)}</dd></div>
                  <div className="cash-line"><dt>Total pembelian</dt><dd>{formatIdr(purchaseTotal)}</dd></div>
                  <div className="cash-line"><dt>Kas setelah pembelian</dt><dd>{formatIdr(before - purchaseTotal)}</dd></div>
                  <div className="cash-line"><dt>Tagihan</dt><dd>{formatIdr(summary.pendingPayablesIdr)}</dd></div>
                  <div className="cash-line"><dt>Sisa setelah tagihan</dt><dd>{formatIdr(afterBills)}</dd></div>
                  <div className="cash-line"><dt>Batas aman kas</dt><dd>{formatIdr(summary.minCashBufferIdr)}</dd></div>
                  <div className={`cash-line border-t pt-3 ${remaining < 0 ? 'text-danger' : 'text-brand'}`}>
                    <dt className="!text-inherit font-semibold">{remaining < 0 ? 'Di bawah batas aman' : remaining > 0 ? 'Di atas batas aman' : 'Tepat di batas aman'}</dt>
                    <dd className="text-lg">{formatIdr(Math.abs(remaining))}</dd>
                  </div>
                </dl>
              ) : (
                <div className="bg-subtle rounded-lg px-4 py-3 text-sm">
                  Proyeksi kas pada usulan awal <strong>{formatIdr(activeCheckpoint.financialImpact.cashAfterIdr)}</strong>
                </div>
              )}
              <div className="section-heading">
                <h3>Rincian {actionLabels[payload.actionType]}</h3>
                {pending && !isViewer && (
                  <button className="btn-quiet" onClick={() => setIsEditing(!isEditing)}>
                    <Pencil size={16} />{isEditing ? 'Kembali ke usulan awal' : purchasing ? 'Ubah pesanan' : 'Ubah usulan'}
                  </button>
                )}
              </div>
              <form className="space-y-4" onSubmit={(event) => {
                event.preventDefault();
                if (pending && !emptyPurchase && !needsOwnerEscalation && !isViewer) void handleDecision(hasHumanEdits ? 'EDIT_AND_APPROVE' : 'APPROVE');
              }}>
                  {payload.actionType === 'CREATE_PURCHASE_ORDER' && (
                    <POCheckpointEditor
                      payload={payload}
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

                  {payload.actionType === 'PUBLISH_MARKETPLACE_PROMO' && (
                    <PromoCheckpointEditor
                      payload={payload}
                      isEditing={isEditing}
                      discountDraft={promoDiscountDraft}
                      quotaDraft={promoQuotaDraft}
                      onChangeDiscount={setPromoDiscountDraft}
                      onChangeQuota={setPromoQuotaDraft}
                    />
                  )}

                  {payload.actionType === 'AUTHORIZE_B2B_CREDIT' && (
                    <CreditCheckpointEditor
                      payload={payload}
                      isEditing={isEditing}
                      limitDraft={creditLimitDraft}
                      depositDraft={creditDepositDraft}
                      termsDraft={creditTermsDraft}
                      onChangeLimit={setCreditLimitDraft}
                      onChangeDeposit={setCreditDepositDraft}
                      onChangeTerms={setCreditTermsDraft}
                    />
                  )}
                {activeCheckpoint.diffSummary.length > 0 && (
                  <div className="rounded-lg bg-subtle p-3 text-sm break-words">
                    <strong>Perubahan yang disetujui</strong>
                    {activeCheckpoint.diffSummary.map((change) => (
                      <p key={change.field}>{change.field} · {String(change.before)} → {String(change.after)}</p>
                    ))}
                  </div>
                )}
                {pending ? (
                  <>
                    {(needsOwnerEscalation || isViewer) && (
                      <p className="warning p-3 rounded-lg text-sm">
                        {isViewer ? 'Akun auditor hanya dapat melihat usulan.' : 'Hanya pemilik usaha yang dapat menyetujui usulan ini.'}{' '}
                        <button type="button" className="underline font-semibold" onClick={() => onNavigateTab('policy')}>Lihat hak akses</button>
                      </p>
                    )}
                    {!isViewer && (
                      <label className="block text-sm font-medium">Catatan keputusan
                        <input className="field mt-1.5 font-normal" value={decisionNote} maxLength={400}
                          placeholder="Tambahkan catatan atau alasan penolakan" onChange={(e) => setDecisionNote(e.target.value)} />
                      </label>
                    )}
                    {emptyPurchase && <p role="alert" className="text-danger">Masukkan jumlah minimal satu unit untuk menyetujui pesanan.</p>}
                    {actionError && <p role="alert" className="text-danger">{actionError}</p>}
                    <div className="flex flex-wrap gap-2 justify-end">
                      <button className="btn-danger" type="button" disabled={isSubmittingDecision || isViewer}
                        onClick={() => void handleDecision('REJECT')}>Tolak</button>
                      <button className="btn-primary" type="submit"
                        disabled={isSubmittingDecision || isViewer || needsOwnerEscalation || emptyPurchase}>
                        <Check size={17} />
                        {isSubmittingDecision ? 'Menyimpan…' : hasHumanEdits ? 'Setujui revisi' : `Setujui ${actionLabels[payload.actionType]}`}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="border-t pt-4 space-y-2">
                    <p className="text-sm">{activeCheckpoint.decisionBy} · {activeCheckpoint.decidedAt && formatDateTimeWib(activeCheckpoint.decidedAt)} WIB</p>
                    {activeCheckpoint.decisionNote && <p className="muted break-words">{activeCheckpoint.decisionNote}</p>}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="btn" onClick={() => onNavigateTab('procurement')}>Lihat dokumen</button>
                      <button type="button" className="btn-quiet" onClick={() => onNavigateTab('audit')}>Lihat riwayat</button>
                    </div>
                  </div>
                )}
              </form>
            </section>
            <RunSteps key={activeRun.id} run={activeRun} />
          </div>
        </div>
      )}

      <div className="grid gap-5 min-[850px]:grid-cols-[1.28fr_1fr] lg:grid-cols-1 min-[1120px]:grid-cols-[1.28fr_1fr]">
        <CashForecast summary={summary} onDetails={() => onNavigateTab('analytics')} />
        <section className="panel panel-pad flex flex-col gap-4 order-first min-[850px]:order-none">
          <div className="section-heading">
            <h2 className="flex items-center gap-2"><ClipboardCheck size={21} className="text-brand" />Asisten NiagaPilot</h2>
            <span className="text-[13px] font-medium inline-flex gap-1.5 items-center text-muted">
              <span className="size-2 rounded-full bg-brand" />
              {summary.aiMode === 'deterministic' ? 'Mode demo' : summary.aiMode === 'gemini' ? 'Gemini' : 'OpenAI'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pilihan tugas">
            {MISSION_PRESETS.map(({ id, label, prompt: instruction, icon: Icon }) => (
              <button key={id} className={`tab border px-2 justify-start max-[360px]:justify-center max-[360px]:gap-1 max-[360px]:px-1.5 sm:px-3 ${selectedPreset === id ? 'border-brand' : 'border-line'}`}
                aria-pressed={selectedPreset === id} onClick={() => { setSelectedPreset(id); setPrompt(instruction); }}>
                <Icon size={17} className="shrink-0 max-[360px]:hidden" />{label}
              </button>
            ))}
          </div>
          <textarea className="field resize-y min-h-[115px] flex-1 text-base" ref={promptField} maxLength={600}
            aria-label="Instruksi untuk AI" value={prompt} placeholder="Tulis instruksi untuk asisten…"
            onChange={(event) => { setPrompt(event.target.value); setSelectedPreset(undefined); }} />
          {isViewer && <p className="muted">Pilih akun pemilik atau manajer untuk menjalankan tugas.</p>}
          {taskError && <p className="text-danger text-sm flex items-center gap-2" role="alert"><AlertCircle size={18} />{taskError}</p>}
          <button className="btn-primary w-full" disabled={isRunning || isViewer || prompt.trim().length < 4}
            onClick={() => void handleRunMission()}>
            {isRunning ? 'Memproses tugas…' : 'Jalankan tugas'} <ArrowRight size={17} />
          </button>
        </section>
      </div>
      <section className="panel overflow-hidden">
        <div className="section-heading py-3 px-4 sm:px-6">
          <h2>Stok perlu perhatian</h2>
          <button className="btn-quiet" onClick={() => onNavigateTab('inventory')}>Lihat semua <ChevronRight size={16} /></button>
        </div>
        <StockTable inventory={priorityStock} compact onAskAgentAudit={prepareTask} />
      </section>
    </>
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
    <div className="space-y-3 text-sm">
      <p className="muted">Pemasok · <strong className="text-ink">{payload.supplierName}</strong></p>
      <ul className="divide-y divide-line">
        {displayItems.map((item, idx) => (
          <li key={item.sku} className="flex flex-wrap items-center gap-3 py-3">
            <div className="flex-1 min-w-[10rem]">
              <p className="font-semibold">{item.name}</p>
              <p className="muted">{item.sku} · {formatIdr(item.unitPriceIdr)}/unit</p>
            </div>
            {isEditing ? (
              <input type="number" aria-label={`Jumlah ${item.name}`} className="field w-24" min={0} max={500}
                required value={item.qty} onChange={(e) => onChangeItemQty(idx, Number(e.target.value))} />
            ) : <span>{item.qty} unit</span>}
            <strong className="ml-auto text-right">{formatIdr(item.subtotalIdr)}</strong>
          </li>
        ))}
      </ul>
      {isEditing ? (
        <label className="block">Catatan untuk pemasok
          <input className="field mt-2" value={poNotesDraft} onChange={(e) => onChangeNotes(e.target.value)} />
        </label>
      ) : payload.notes && <p className="muted">{payload.notes}</p>}
      <div className="section-heading font-bold border-t pt-3">
        <span>Total pesanan</span><span>{formatIdr(displayTotal)}</span>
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
    <div className="space-y-4 text-sm">
      <p className="muted">{payload.title} · {payload.channels.join(' dan ')}</p>
      {isEditing ? (
        <div className="grid sm:grid-cols-2 gap-4">
          <label>Diskon {activeDiscount}%
            <input type="range" className="w-full block h-11 mt-2" min={5} max={45} value={activeDiscount}
              onChange={(e) => onChangeDiscount(Number(e.target.value))} />
          </label>
          <label>Kuota promo (unit)
            <input type="number" className="field mt-2" required min={5} max={200} value={activeQuota}
              onChange={(e) => onChangeQuota(Number(e.target.value))} />
          </label>
        </div>
      ) : <p className="font-semibold">Diskon {activeDiscount}% · Kuota {activeQuota} unit</p>}
      {payload.items.map((item) => {
        const price = isEditing ? Math.round(item.originalPriceIdr * (100 - activeDiscount) / 100 / 500) * 500 : item.promoPriceIdr;
        const margin = isEditing ? ((price - item.unitCostIdr) / price) * 100 : item.netMarginPct;
        return (
          <div key={item.sku} className="section-heading border-t pt-3">
            <div>
              <h3>{item.name}</h3>
              <p className="muted">{formatIdr(item.originalPriceIdr)} → {formatIdr(price)}</p>
            </div>
            <span className={`tag ${margin < 15 ? 'warning' : 'positive'}`}>
              Margin {margin.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%
            </span>
          </div>
        );
      })}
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
    <div className="space-y-4 text-sm">
      <h3>{payload.resellerName}</h3>
      {isEditing ? (
        <div className="grid sm:grid-cols-[1.5fr_1fr_1fr] gap-3">
          <label>Limit kredit (Rp)
            <input className="field mt-2" type="number" required min={500000} value={limitDraft}
              onChange={(e) => onChangeLimit(Number(e.target.value))} />
          </label>
          <label>Uang muka (%)
            <input className="field mt-2" type="number" required min={0} max={100} value={depositDraft}
              onChange={(e) => onChangeDeposit(Number(e.target.value))} />
          </label>
          <label>Tempo (hari)
            <input className="field mt-2" type="number" required min={3} max={45} value={termsDraft}
              onChange={(e) => onChangeTerms(Number(e.target.value))} />
          </label>
        </div>
      ) : (
        <dl className="space-y-2">
          <div className="cash-line"><dt>Limit kredit</dt><dd>{formatIdr(payload.approvedLimitIdr)}</dd></div>
          <div className="cash-line"><dt>Uang muka</dt><dd>{payload.requireDepositPct}%</dd></div>
          <div className="cash-line"><dt>Jatuh tempo</dt><dd>{payload.paymentTermsDays} hari</dd></div>
        </dl>
      )}
      <p className="muted">{payload.riskNotes}</p>
    </div>
  );
}
