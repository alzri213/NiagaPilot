import { ArrowRight, Check, CheckCircle2, Play, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import {
  IconAgentBrain,
  IconCashTrajectory,
  IconFlashSpike,
  IconGuardrailShield,
  IconGuideBook,
  IconHitlGate,
  IconLedgerDocs,
  IconMissionCore,
  IconOmniWarehouse,
  IconPulseWebhook,
} from './NiagaIcons';

interface OnboardingGuideModalProps {
  open: boolean;
  onClose: (dontShowAgain: boolean) => void;
  onQuickStartMission?: () => void;
}

type GuideTab = 'workflow' | 'modules' | 'demo_tips';

export function OnboardingGuideModal({
  open,
  onClose,
  onQuickStartMission,
}: OnboardingGuideModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('workflow');
  const [dontShowAgain, setDontShowAgain] = useState(true);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fade-in"
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[#0C0E14]/98 border border-white/[0.12] shadow-[0_28px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(16,185,129,0.12)] overflow-hidden animate-fade-slide-up">
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] bg-gradient-to-r from-emerald-500/10 via-indigo-500/5 to-transparent flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size={40} animated />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="guide-modal-title" className="text-sm sm:text-base font-extrabold text-zinc-50">
                  Buku Panduan Mekanisme NiagaPilot
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                  <IconGuideBook className="w-3 h-3" />
                  Panduan Interaktif
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Pahami bagaimana kolaborasi Manusia–AI bekerja di luar chatbot biasa: dari pemecahan tugas, tool calling, hingga Human-in-the-Loop Gate.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onClose(dontShowAgain)}
            aria-label="Tutup buku panduan"
            className="p-1.5 rounded-xl border border-white/[0.08] bg-zinc-900/80 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Tabs Inside Guidebook */}
        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-white/[0.06] flex items-center gap-2 overflow-x-auto whitespace-nowrap shrink-0 bg-zinc-950/40">
          {[
            { id: 'workflow' as const, label: '1. Alur Kerja Agentic & HITL' },
            { id: 'modules' as const, label: '2. Fungsi 6 Modul Aplikasi' },
            { id: 'demo_tips' as const, label: '3. Skenario Uji Coba Cepat (60 Detik)' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`text-xs font-semibold px-3.5 py-1.5 rounded-xl border transition-all ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200 shadow-sm'
                    : 'border-white/[0.07] bg-zinc-900/60 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs">
          {activeTab === 'workflow' && (
            <div className="space-y-4 animate-fade-in">
              {/* Contrast Banner */}
              <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-bold text-indigo-200 flex items-center gap-1.5">
                    <IconAgentBrain className="w-4 h-4 text-indigo-300" />
                    Mengapa NiagaPilot Bukan Chatbot Tanya-Jawab Biasa?
                  </div>
                  <p className="text-zinc-300 leading-relaxed">
                    Chatbot biasa hanya membalas teks saran. <strong className="text-zinc-100">NiagaPilot</strong> langsung membaca database stok &amp; kas toko, menghitung angka belanja aman, menyusun dokumen resmi, dan menembakkan webhook — <strong className="text-amber-300">namun transaksi bernilai tinggi selalu dikunci sampai Anda menekan Setuju</strong>.
                  </p>
                </div>
              </div>

              {/* 4-Step Visual Flow */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-zinc-900/80 border border-white/[0.08] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      LANGKAH 1
                    </span>
                    <IconMissionCore className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="font-bold text-zinc-100">Instruksi &amp; Task Decomposition</div>
                  <p className="text-zinc-400 leading-relaxed">
                    Anda memilih misi siap pakai atau mengetik perintah bebas. Agen memecah instruksi menjadi 4–5 sub-tugas berurutan (atau melakukan <em>Adaptive Re-plan</em> jika kas tidak cukup).
                  </p>
                </div>

                <div className="rounded-xl bg-zinc-900/80 border border-white/[0.08] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      LANGKAH 2
                    </span>
                    <IconOmniWarehouse className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="font-bold text-zinc-100">Eksekusi Tool Nyata (Read &amp; Draft)</div>
                  <p className="text-zinc-400 leading-relaxed">
                    Agen memanggil tool <code className="font-mono text-indigo-300">query_inventory_health</code>, <code className="font-mono text-indigo-300">query_cashflow</code>, katalog supplier, hingga menyusun draf dokumen. Klik <em>Inspect Tool Payload</em> untuk melihat JSON asli!
                  </p>
                </div>

                <div className="rounded-xl bg-amber-500/10 border border-amber-500/45 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      LANGKAH 3 • HITL GATE
                    </span>
                    <IconHitlGate className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="font-bold text-amber-200">Gerbang Persetujuan Manusia</div>
                  <p className="text-zinc-300 leading-relaxed">
                    Sebelum mengeluarkan uang (PO), mengubah harga promo, atau menyetujui kredit B2B, agen <strong>berhenti otomatis</strong>. Anda bisa klik <strong>Approve</strong>, <strong>Edit/Revisi Parameter</strong>, atau <strong>Reject</strong>.
                  </p>
                </div>

                <div className="rounded-xl bg-zinc-900/80 border border-white/[0.08] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      LANGKAH 4
                    </span>
                    <IconPulseWebhook className="w-4 h-4 text-cyan-300" />
                  </div>
                  <div className="font-bold text-zinc-100">Mutasi DB, Webhook &amp; Audit Log</div>
                  <p className="text-zinc-400 leading-relaxed">
                    Setelah Anda setujui, dokumen PO difinalisasi, saldo kas diperbarui, payload JSON dikirim via HTTP Webhook, dan selisih revisi Anda terekam abadi di Audit Trail.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'modules' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
              {[
                {
                  icon: IconMissionCore,
                  title: '1. Command Center',
                  desc: 'Pusat eksekusi misi agen AI, inspeksi JSON tool calling, serta panel HITL untuk Approve, Edit/Revisi, atau Reject.',
                  tone: 'text-emerald-400',
                },
                {
                  icon: IconOmniWarehouse,
                  title: '2. Inventori & Kanal',
                  desc: 'Pantau sisa hari stok Shopee/Tokopedia/POS dan picu "Simulasi Flash Spike" untuk melihat stok berkurang real-time.',
                  tone: 'text-cyan-400',
                },
                {
                  icon: IconLedgerDocs,
                  title: '3. Pengadaan & Dokumen',
                  desc: 'Lihat PO, kampanye promo, pengajuan kredit reseller B2B, serta pratinjau dokumen formal siap cetak PDF/unduh JSON.',
                  tone: 'text-indigo-400',
                },
                {
                  icon: IconCashTrajectory,
                  title: '4. Analitik & Forecast',
                  desc: 'Grafik proyeksi arus kas 14 hari (Baseline vs Setelah PO) beserta kurva sensitivitas diskon terhadap net margin.',
                  tone: 'text-emerald-400',
                },
                {
                  icon: IconGuardrailShield,
                  title: '5. Kebijakan HITL & RBAC',
                  desc: 'Ubah batas nominal auto-approve, safety cash buffer, URL webhook eksternal, serta uji aturan hak akses (RBAC).',
                  tone: 'text-amber-400',
                },
                {
                  icon: IconPulseWebhook,
                  title: '6. Audit & Webhook',
                  desc: 'Inspeksi payload HTTP webhook yang terkirim dan unduh seluruh riwayat keputusan manusia ke format CSV atau JSON.',
                  tone: 'text-indigo-300',
                },
              ].map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.title}
                    className="rounded-xl bg-zinc-900/75 border border-white/[0.08] p-3.5 flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-zinc-950 border border-white/[0.08] flex items-center justify-center shrink-0">
                      <Icon className={`w-4 h-4 ${mod.tone}`} />
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-zinc-100">{mod.title}</div>
                      <p className="text-zinc-400 leading-relaxed">{mod.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'demo_tips' && (
            <div className="space-y-3 animate-fade-in">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 p-3.5 space-y-2">
                <div className="font-bold text-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Panduan Simulasi Alur Kerja (60 Detik)
                </div>
                <ol className="list-decimal pl-4 space-y-1.5 text-zinc-300 leading-relaxed">
                  <li>
                    Klik misi <strong>1. Audit Stok &amp; PO Aman</strong> lalu tekan <strong>Jalankan Agen</strong> → perhatikan tugas terpecah &amp; berhenti di Checkpoint HITL.
                  </li>
                  <li>
                    Klik <strong>Edit / Revisi Parameter</strong> pada kartu kanan, ubah jumlah barang, dan klik <strong>Simpan Revisi &amp; Approve</strong>.
                  </li>
                  <li>
                    Buka menu <strong>Pengadaan &amp; Dokumen</strong> untuk pratinjau dokumen PO final, lalu cek <strong>Audit &amp; Webhook</strong> untuk melihat bukti HTTP 200 &amp; diff revisi.
                  </li>
                  <li>
                    <strong>Uji RBAC &amp; Adaptive Re-plan:</strong> Ganti akun di pojok kanan atas ke <em>Sinta Dewi (Manajer Operasional)</em>, jalankan misi <strong>4. Adaptive Budget Crunch</strong>, lalu coba klik <em>Approve</em> — sistem otomatis menegakkan penolakan <code>403 RBAC</code>.
                  </li>
                  <li>
                    <strong>Uji Flash Spike:</strong> Masuk ke <strong>Inventori &amp; Kanal</strong> <IconFlashSpike className="inline w-3.5 h-3.5 text-amber-400" /> lalu klik <em>Simulasi Flash Spike Shopee</em> untuk memicu penurunan stok seketika.
                  </li>
                  <li>
                    Tekan <strong>Reset Demo</strong> di bar atas kapan saja untuk mengembalikan semua data sintetis ke awal.
                  </li>
                </ol>
              </div>

              <div className="rounded-xl bg-zinc-900/75 border border-white/[0.08] p-3 flex items-center gap-2.5 text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  Seluruh data toko <strong>Kopi &amp; Kriya Nusantara</strong>, supplier, reseller, dan transaksi merupakan data sintetis aman tanpa informasi pribadi nyata.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Footer Controls */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-white/[0.08] bg-zinc-950/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            role="checkbox"
            aria-checked={dontShowAgain}
            onClick={() => setDontShowAgain((prev) => !prev)}
            className="inline-flex items-center gap-2.5 text-xs text-zinc-300 hover:text-zinc-100 cursor-pointer select-none text-left group"
          >
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center transition shrink-0 ${
                dontShowAgain
                  ? 'bg-emerald-500 border-emerald-400 text-zinc-950 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                  : 'bg-zinc-900 border-zinc-600 group-hover:border-zinc-400'
              }`}
            >
              {dontShowAgain && <Check className="w-3 h-3 stroke-[3]" />}
            </span>
            <span>Jangan tampilkan otomatis saat masuk (tetap bisa dibuka lewat menu Panduan di atas)</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {onQuickStartMission && (
              <button
                type="button"
                onClick={() => {
                  onClose(dontShowAgain);
                  onQuickStartMission();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-500/45 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25 font-semibold text-xs transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Langsung Uji Misi #1</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onClose(dontShowAgain)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-bold text-xs hover:brightness-110 transition shadow-lg shadow-emerald-500/20"
            >
              <span>Mulai Eksplorasi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
