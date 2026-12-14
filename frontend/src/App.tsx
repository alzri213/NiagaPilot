import { AlertTriangle, BookOpen, CalendarDays, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AnalyticsForecastView } from './components/AnalyticsForecastView';
import { AuditWebhookView } from './components/AuditWebhookView';
import { BrandLogo } from './components/BrandLogo';
import { Dialog } from './components/Dialog';
import { CommandCenterView } from './components/CommandCenterView';
import { InventoryOmnichannelView } from './components/InventoryOmnichannelView';
import { KpiRibbon } from './components/KpiRibbon';
import { OnboardingGuideModal } from './components/OnboardingGuideModal';
import { PolicyRbacView } from './components/PolicyRbacView';
import { ProcurementDocumentsView } from './components/ProcurementDocumentsView';
import { type NavTabId, SidebarNav } from './components/SidebarNav';
import { ThemeSwitch, TopBar } from './components/TopBar';
import { API_BASE_URL, apiClient } from './lib/api';
import type { DemoAccount, PolicyConfig, WorkspaceResponse } from './types/niagapilot';

const titles: Record<NavTabId, string> = {
  command: 'Ringkasan usaha',
  inventory: 'Persediaan',
  procurement: 'Pengadaan',
  analytics: 'Arus kas',
  audit: 'Riwayat aktivitas',
  policy: 'Pengaturan',
};

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceResponse | null>(null);
  const [activeTab, setActiveTab] = useState<NavTabId>('command');
  const [activeAccountId, setActiveAccountId] = useState<string>('acc-owner');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [promptDraft, setPromptDraft] = useState<string | undefined>(undefined);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [showGuideHint, setShowGuideHint] = useState(() => {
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

  function goToTab(tab: NavTabId) {
    setActiveTab(tab);
    setMobileDrawerOpen(false);
    window.scrollTo(0, 0);
  }

  if (loading || loadError || !workspace) {
    return (
      <main className="min-h-dvh flex flex-col gap-6 items-center justify-center p-5">
        <div className="panel panel-pad space-y-4 max-w-lg w-full">
          <div className="flex items-center gap-3 font-bold text-xl"><BrandLogo />NiagaPilot</div>
          {loading ? (
            <p role="status" className="muted">Memuat data toko…</p>
          ) : (
            <>
              <h1 className="flex gap-2 items-center text-xl"><AlertTriangle className="text-warning" />Data toko belum dapat dimuat</h1>
              <p role="alert" className="muted break-words">{loadError} Periksa koneksi ke {API_BASE_URL}.</p>
              <button className="btn-primary" onClick={() => {
                setLoading(true);
                void loadWorkspace();
              }}><RefreshCw size={17} />Coba lagi</button>
            </>
          )}
        </div>
        {!loading && <ThemeSwitch />}
      </main>
    );
  }

  const { state, summary } = workspace;
  const activeAccount: DemoAccount =
    state.demoAccounts.find((a) => a.id === activeAccountId) || state.demoAccounts[0];

  async function handleTriggerRun(prompt: string, presetId?: string): Promise<void> {
    const run = await apiClient.createAgentRun({
      prompt,
      presetId,
      actorName: activeAccount.name,
      actorRole: activeAccount.role,
    });
    await loadWorkspace();
    showToast(
      run.status === 'awaiting_approval'
        ? 'Usulan siap ditinjau.'
        : 'Tugas selesai.'
    );
    setSelectedRunId(run.id);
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
        ? 'Usulan ditolak.'
        : 'Usulan disetujui. Dokumen sudah diperbarui.'
    );
  }

  async function handleResetDemo() {
    setIsResetting(true);
    try {
      const fresh = await apiClient.resetSystem();
      setWorkspace(fresh);
      setSelectedRunId(null);
      setPromptDraft(undefined);
      setResetOpen(false);
      goToTab('command');
      showToast('Data demo telah dikembalikan ke kondisi awal.');
    } catch (error) {
      setResetOpen(false);
      showToast(error instanceof Error ? error.message : 'Gagal mengatur ulang data demo.');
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
    showToast(`Stok diperbarui setelah simulasi pesanan ${channel}.`);
  }

  async function handleSavePolicy(policy: PolicyConfig) {
    const next = await apiClient.updatePolicy({
      ...policy,
      actorName: activeAccount.name,
      actorRole: activeAccount.role,
    });
    setWorkspace(next);
    showToast('Pengaturan persetujuan disimpan.');
  }

  function handleSendPromptToCommand(prompt: string) {
    setPromptDraft(prompt);
    goToTab('command');
  }

  function handleCloseGuide(dontShowAgain: boolean) {
    setGuideOpen(false);
    setShowGuideHint(!dontShowAgain);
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

  const date = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full', timeZone: 'Asia/Jakarta',
  }).format(new Date());

  return (
    <div className="flex min-h-dvh">
      <SidebarNav
        activeTab={activeTab} onSelectTab={goToTab} summary={summary}
        readOnly={activeAccount.role === 'auditor_viewer'}
        mobileDrawerOpen={mobileDrawerOpen}
        onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
        desktopCollapsed={desktopCollapsed}
        onToggleDesktopCollapse={() => setDesktopCollapsed((prev) => !prev)}
        onOpenGuide={() => { setMobileDrawerOpen(false); setGuideOpen(true); }}
        onReset={() => { setMobileDrawerOpen(false); setResetOpen(true); }}
      />
      <div className="min-w-0 flex-1">
        <TopBar
          storeName={state.storeName}
          accounts={state.demoAccounts}
          activeAccount={activeAccount}
          onSelectAccount={(account) => {
            setActiveAccountId(account.id);
            showToast(`Akun aktif · ${account.name}`);
          }}
          summary={summary}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        />
        <main className="mx-auto w-full max-w-[1480px] px-4 sm:px-6 xl:px-9 pt-5 sm:pt-7 pb-28 lg:pb-10 space-y-5 sm:space-y-6">
          <div className="section-heading">
            <h1>{titles[activeTab]}</h1>
            <span className="flex gap-2 items-center text-sm text-muted"><CalendarDays size={17} />{date}</span>
          </div>
          {activeTab === 'command' && (
            <>
              <KpiRibbon summary={summary} />
              <CommandCenterView
                key={state.lastResetAt}
                runs={state.runs}
                selectedRunId={selectedRunId}
                onSelectRun={setSelectedRunId}
                inventory={state.inventory}
                activeAccount={activeAccount}
                summary={summary}
                initialPromptDraft={promptDraft}
                onConsumePromptDraft={() => setPromptDraft(undefined)}
                onTriggerRun={handleTriggerRun}
                onSubmitDecision={handleSubmitDecision}
                onNavigateTab={goToTab}
              />
              {showGuideHint && (
                <div className="flex items-center justify-between gap-2 text-sm">
                  <button className="btn-quiet" onClick={() => setGuideOpen(true)}>
                    <BookOpen size={18} />Pelajari cara menggunakan NiagaPilot
                  </button>
                  <button className="btn-icon" aria-label="Sembunyikan pengingat panduan" onClick={() => handleCloseGuide(true)}>
                    <X size={18} />
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === 'inventory' && (
            <InventoryOmnichannelView
              inventory={state.inventory}
              channelOrders={state.channelOrders}
              readOnly={activeAccount.role === 'auditor_viewer'}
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
                showToast(`Akun aktif · ${acc.name}`);
              }}
              onSavePolicy={handleSavePolicy}
            />
          )}

          {activeTab === 'audit' && (
            <AuditWebhookView auditLogs={state.auditLogs} webhooks={state.webhooks} />
          )}
        </main>
      </div>

      {guideOpen && (
        <OnboardingGuideModal
          onClose={handleCloseGuide}
          canRun={activeAccount.role !== 'auditor_viewer'}
          onQuickStartMission={() => {
            goToTab('command');
            void handleTriggerRun('Periksa stok kritis dan siapkan pesanan pembelian sesuai anggaran.', 'restock')
              .catch((error) => showToast(error instanceof Error ? error.message : 'Gagal memeriksa stok.'));
          }}
        />
      )}
      {resetOpen && (
        <Dialog title="Atur ulang data demo?" onClose={() => setResetOpen(false)}>
          <div className="panel-pad space-y-5">
            <p>Stok dan kas akan kembali ke kondisi awal. Usulan, dokumen, dan riwayat demo saat ini akan dihapus.</p>
            <div className="flex justify-end gap-2">
              <button className="btn" onClick={() => setResetOpen(false)}>Batal</button>
              <button className="btn-danger" disabled={isResetting} onClick={() => void handleResetDemo()}>
                {isResetting ? 'Mengatur ulang…' : 'Atur ulang'}
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {toastMessage && (
        <div role="status" className="fixed bottom-24 lg:bottom-6 z-30 inset-x-4 sm:left-auto sm:right-6 sm:max-w-md panel pl-4 pr-1 py-1 text-sm shadow-lg flex items-center justify-between gap-2">
          {toastMessage}
          <button className="btn-icon" onClick={() => setToastMessage(null)} aria-label="Tutup notifikasi">
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
