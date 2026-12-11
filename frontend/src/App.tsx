import { AlertTriangle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AnalyticsForecastView } from './components/AnalyticsForecastView';
import { AuditWebhookView } from './components/AuditWebhookView';
import { BrandLogo } from './components/BrandLogo';
import { CommandCenterView } from './components/CommandCenterView';
import { InventoryOmnichannelView } from './components/InventoryOmnichannelView';
import { KpiRibbon } from './components/KpiRibbon';
import { OnboardingGuideModal } from './components/OnboardingGuideModal';
import { PolicyRbacView } from './components/PolicyRbacView';
import { ProcurementDocumentsView } from './components/ProcurementDocumentsView';
import { type NavTabId, SidebarNav } from './components/SidebarNav';
import { TopBar } from './components/TopBar';
import { API_BASE_URL, apiClient } from './lib/api';
import type { AgentRun, DemoAccount, PolicyConfig, WorkspaceResponse } from './types/niagapilot';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [activeTab, setActiveTab] = useState<NavTabId>('command');
  const [activeAccountId, setActiveAccountId] = useState<string>('acc-owner');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [promptDraft, setPromptDraft] = useState<string | undefined>(undefined);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('niagapilot_guide_seen_v1') !== 'true';
    } catch {
      return true;
    }
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const loadWorkspace = useCallback(async () => {
    try {
      setLoadError(null);
      const data = await apiClient.getWorkspace();
      setWorkspace(data);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke server API NiagaPilot.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07070A] bg-command-grid flex items-center justify-center p-6">
        <div className="glass-card rounded-2xl px-6 py-5 text-center space-y-3 animate-fade-slide-up">
          <BrandLogo size={52} animated className="mx-auto" />
          <div className="text-sm font-semibold text-zinc-100">Memuat NiagaPilot Command Center...</div>
          <div className="text-xs font-mono text-zinc-500">{API_BASE_URL}</div>
        </div>
      </div>
    );
  }

  if (loadError || !workspace) {
    return (
      <div className="min-h-screen bg-[#07070A] bg-command-grid flex items-center justify-center p-6">
        <div className="max-w-md w-full glass-card rounded-2xl border-rose-500/40 p-6 space-y-4 animate-fade-slide-up">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
            <AlertTriangle className="w-5 h-5" />
            <span>Koneksi Backend API Terputus</span>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            {loadError || 'Workspace gagal dimuat.'} Pastikan backend berjalan dan <code className="font-mono text-indigo-300">VITE_API_BASE_URL</code> mengarah ke URL backend aktif (<code className="font-mono">{API_BASE_URL}</code>).
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadWorkspace();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Coba Sambungkan Ulang
          </button>
        </div>
      </div>
    );
  }

  const { state, summary } = workspace;
  const activeAccount: DemoAccount =
    state.demoAccounts.find((a) => a.id === activeAccountId) || state.demoAccounts[0];

  async function handleTriggerRun(prompt: string, presetId?: string): Promise<AgentRun> {
    const run = await apiClient.createAgentRun({
      prompt,
      presetId,
      actorName: activeAccount.name,
      actorRole: activeAccount.role,
    });
    await loadWorkspace();
    showToast(
      run.status === 'awaiting_approval'
        ? 'Agen selesai merencanakan & berhenti di Gerbang Persetujuan HITL.'
        : 'Misi agen selesai dieksekusi.'
    );
    return run;
  }

  async function handleSubmitDecision(
    runId: string,
    checkpointId: string,
    payload: {
      decision: 'APPROVE' | 'EDIT_AND_APPROVE' | 'REJECT';
      note?: string;
      editedPayload?: Record<string, unknown>;
    }
  ) {
    await apiClient.submitDecision(runId, checkpointId, {
      ...payload,
      actorName: activeAccount.name,
      actorRole: activeAccount.role,
    });
    await loadWorkspace();
    showToast(
      payload.decision === 'REJECT'
        ? 'Checkpoint ditolak. State & kas tetap aman.'
        : 'Keputusan disetujui! Dokumen difinalisasi & webhook terkirim.'
    );
  }

  async function handleResetDemo() {
    setIsResetting(true);
    try {
      const fresh = await apiClient.resetSystem();
      setWorkspace(fresh);
      showToast('Data toko demo berhasil di-reset ke kondisi awal.');
    } finally {
      setIsResetting(false);
    }
  }

  async function handleSimulateSpike(channel: 'Shopee' | 'Tokopedia' | 'POS Kasir') {
    const next = await apiClient.simulateSpike({
      channel,
      intensity: 'flash_sale',
      actorName: activeAccount.name,
      actorRole: activeAccount.role,
    });
    setWorkspace(next);
    showToast(`Lonjakan pesanan ${channel} disimulasikan — stok gudang diperbarui.`);
  }

  async function handleSavePolicy(policy: PolicyConfig) {
    const next = await apiClient.updatePolicy({
      ...policy,
      actorName: activeAccount.name,
      actorRole: activeAccount.role,
    });
    setWorkspace(next);
    showToast('Kebijakan guardrail HITL diperbarui.');
  }

  function handleSendPromptToCommand(prompt: string) {
    setPromptDraft(prompt);
    setActiveTab('command');
  }

  function handleCloseGuide(dontShowAgain: boolean) {
    setGuideOpen(false);
    try {
      if (dontShowAgain) {
        window.localStorage.setItem('niagapilot_guide_seen_v1', 'true');
      } else {
        window.localStorage.removeItem('niagapilot_guide_seen_v1');
      }
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }

  async function handleQuickStartMission() {
    setActiveTab('command');
    const runner =
      activeAccount.role === 'auditor_viewer'
        ? state.demoAccounts[0]
        : activeAccount;
    if (runner.id !== activeAccount.id) {
      setActiveAccountId(runner.id);
    }
    try {
      await apiClient.createAgentRun({
        prompt:
          'Audit stok kritis yang berisiko habis dalam 3 hari, cek kondisi kas & tagihan jatuh tempo, lalu susun draf Purchase Order paling aman.',
        presetId: 'restock',
        actorName: runner.name,
        actorRole: runner.role,
      });
      await loadWorkspace();
      showToast('Misi #1 berjalan! Silakan tinjau Task Decomposition & HITL Gate di kanan.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menjalankan misi cepat.');
    }
  }

  return (
    <div className="min-h-screen bg-[#07070A] bg-command-grid text-zinc-100 flex flex-col lg:flex-row">
      <SidebarNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        summary={summary}
        apiBaseUrl={API_BASE_URL}
        mobileDrawerOpen={mobileDrawerOpen}
        onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
        desktopCollapsed={desktopCollapsed}
        onToggleDesktopCollapse={() => setDesktopCollapsed((prev) => !prev)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          storeName={state.storeName}
          storeTagline={state.storeTagline}
          accounts={state.demoAccounts}
          activeAccount={activeAccount}
          onSelectAccount={(acc) => {
            setActiveAccountId(acc.id);
            showToast(`Berpindah peran ke ${acc.name} (${acc.roleLabel}).`);
          }}
          onResetDemo={handleResetDemo}
          isResetting={isResetting}
          summary={summary}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          onOpenGuide={() => setGuideOpen(true)}
        />

        <main className="flex-1 p-3.5 sm:p-6 pb-24 lg:pb-8 space-y-4 sm:space-y-5 max-w-[1440px] w-full mx-auto">
          <KpiRibbon summary={summary} />

          <div key={activeTab} className="animate-fade-slide-up">
            {activeTab === 'command' && (
              <CommandCenterView
                runs={state.runs}
                activeAccount={activeAccount}
                summary={summary}
                initialPromptDraft={promptDraft}
                onConsumePromptDraft={() => setPromptDraft(undefined)}
                onTriggerRun={handleTriggerRun}
                onSubmitDecision={handleSubmitDecision}
                onNavigateTab={(t) => setActiveTab(t)}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryOmnichannelView
                inventory={state.inventory}
                channelOrders={state.channelOrders}
                onSimulateSpike={handleSimulateSpike}
                onAskAgentAudit={handleSendPromptToCommand}
              />
            )}

            {activeTab === 'procurement' && (
              <ProcurementDocumentsView
                purchaseOrders={state.purchaseOrders}
                promoCampaigns={state.promoCampaigns}
                creditRequests={state.creditRequests}
                documents={state.documents}
                storeName={state.storeName}
                onTriggerCreditAudit={(reseller) =>
                  handleSendPromptToCommand(
                    `Evaluasi kelayakan kredit reseller ${reseller} berdasarkan histori pembayaran dan kondisi kas saat ini.`
                  )
                }
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsForecastView summary={summary} inventory={state.inventory} />
            )}

            {activeTab === 'policy' && (
              <PolicyRbacView
                policy={state.policy}
                accounts={state.demoAccounts}
                activeAccount={activeAccount}
                onSelectAccount={(acc) => {
                  setActiveAccountId(acc.id);
                  showToast(`Peran aktif: ${acc.name}`);
                }}
                onSavePolicy={handleSavePolicy}
              />
            )}

            {activeTab === 'audit' && (
              <AuditWebhookView auditLogs={state.auditLogs} webhooks={state.webhooks} />
            )}
          </div>
        </main>
      </div>

      <OnboardingGuideModal
        open={guideOpen}
        onClose={handleCloseGuide}
        onQuickStartMission={() => void handleQuickStartMission()}
      />

      {/* Floating Top-Right Feedback Alert */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 left-3 right-3 sm:left-auto sm:top-4 sm:right-5 z-[60] sm:max-w-sm rounded-2xl bg-[#0D1318]/95 backdrop-blur-2xl border border-emerald-500/45 px-4 py-3 text-xs text-zinc-100 shadow-[0_18px_42px_rgba(0,0,0,0.85),0_0_24px_rgba(16,185,129,0.18)] flex items-center justify-between gap-3 animate-fade-slide-up"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </span>
            <span className="leading-snug">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Tutup notifikasi"
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
