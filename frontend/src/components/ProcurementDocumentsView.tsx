import { Download, Eye, Printer, Tag } from 'lucide-react';
import { useState } from 'react';
import { formatDateTimeWib, formatIdr } from '../lib/formatters';
import type {
  B2BCreditRequest,
  GeneratedDocument,
  PromoCampaign,
  PurchaseOrder,
} from '../types/niagapilot';
import { IconAgentBrain, IconLedgerDocs, IconRoleBadge } from './NiagaIcons';

interface ProcurementDocumentsViewProps {
  purchaseOrders: PurchaseOrder[];
  promoCampaigns: PromoCampaign[];
  creditRequests: B2BCreditRequest[];
  documents: GeneratedDocument[];
  storeName: string;
  onTriggerCreditAudit: (resellerName: string) => void;
}

export function ProcurementDocumentsView({
  purchaseOrders,
  promoCampaigns,
  creditRequests,
  documents,
  storeName,
  onTriggerCreditAudit,
}: ProcurementDocumentsViewProps) {
  const [previewDoc, setPreviewDoc] = useState<GeneratedDocument | null>(null);

  function downloadJsonDoc(doc: GeneratedDocument) {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.docNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-50 flex items-center gap-2">
              <IconLedgerDocs className="w-4 h-4 text-emerald-400" />
              Dokumen Terstruktur Hasil Agen (PO, Promo Brief, Credit Memo)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Setiap alur agen menghasilkan dokumen terstruktur berstatus DRAFT yang berubah menjadi FINALIZED setelah disetujui pada Gerbang HITL.
            </p>
          </div>
          <span className="text-xs font-mono text-zinc-400">{documents.length} dokumen</span>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-400">
            Belum ada dokumen yang dibuat. Jalankan misi di Command Center untuk melihat pembuatan dokumen PO, Promo Brief, atau Credit Memo otomatis.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="glass-card glass-card-interactive rounded-xl p-3.5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-indigo-300 font-semibold">
                      {doc.docNumber}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                        doc.status === 'FINALIZED'
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : doc.status === 'VOID'
                            ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                            : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-zinc-100">{doc.title}</div>
                  <div className="text-[11px] text-zinc-400">{doc.counterparty}</div>
                  <div className="font-mono text-xs font-semibold text-emerald-400">
                    {formatIdr(doc.totalIdr)}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <span className="text-[10px] font-mono text-zinc-500">
                    {formatDateTimeWib(doc.createdAt)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 transition"
                    >
                      <Eye className="w-3 h-3" />
                      Pratinjau
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadJsonDoc(doc)}
                      className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-zinc-700 hover:border-zinc-500 text-zinc-300 transition"
                      title="Unduh JSON"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-zinc-100">
            Purchase Order &amp; Promo Terotorisasi
          </h3>
          {purchaseOrders.length === 0 && promoCampaigns.length === 0 ? (
            <p className="text-xs text-zinc-400 py-4">
              Belum ada PO atau Promo yang disetujui pada sesi ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {purchaseOrders.map((po) => (
                <div
                  key={po.id}
                  className="rounded-xl bg-zinc-900/70 border border-white/[0.07] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-emerald-300">{po.poNumber}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                      {po.status} {po.editedByHuman ? '• EDITED HITL' : ''}
                    </span>
                  </div>
                  <div className="text-zinc-200 font-medium">{po.supplierName}</div>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span>Approved by: {po.approvedBy}</span>
                    <span className="font-mono font-bold text-zinc-100">
                      {formatIdr(po.totalIdr)}
                    </span>
                  </div>
                </div>
              ))}

              {promoCampaigns.map((prm) => (
                <div
                  key={prm.id}
                  className="rounded-xl bg-zinc-900/70 border border-indigo-500/30 p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-indigo-300 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      {prm.campaignCode}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                      {prm.status}
                    </span>
                  </div>
                  <div className="text-zinc-200 font-medium">{prm.title}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-400">
                    <span>Kanal: {prm.channels.join(', ')} • Kuota {prm.quotaUnits} pcs</span>
                    <span className="font-mono text-emerald-400">Margin {prm.avgNetMarginPct}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <IconRoleBadge className="w-4 h-4 text-indigo-400" />
            Antrean Permintaan Kredit Reseller B2B
          </h3>
          <div className="space-y-2.5">
            {creditRequests.map((cr) => (
              <div
                key={cr.id}
                className="rounded-xl bg-zinc-900/70 border border-white/[0.07] p-3.5 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-zinc-100">{cr.resellerName}</div>
                    <div className="text-[11px] text-zinc-400">
                      {cr.city} • {cr.tier} • {cr.historicalOrdersCount} order historis • Telat 90H: {cr.latePayments90d}x
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                      cr.status === 'APPROVED'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {cr.status}
                  </span>
                </div>

                <div className="text-zinc-300">{cr.itemsSummary}</div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-emerald-300 font-semibold">
                    Pengajuan: {formatIdr(cr.requestedAmountIdr)} (Net-{cr.paymentTermsDays})
                  </span>
                  {cr.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => onTriggerCreditAudit(cr.resellerName)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/30 font-medium transition"
                    >
                      <IconAgentBrain className="w-3.5 h-3.5" />
                      Evaluasi dengan AI
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Print-Ready Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden animate-fade-slide-up">
            <div className="px-4 sm:px-5 py-3.5 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="font-mono text-xs text-zinc-300">
                Pratinjau Dokumen — {previewDoc.docNumber}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print / PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-zinc-700 text-zinc-300"
                >
                  Tutup
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-5 text-xs bg-white text-zinc-900 overflow-y-auto">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4">
                <div>
                  <div className="text-base font-extrabold tracking-tight">{storeName}</div>
                  <div className="text-zinc-500">Generated by NiagaPilot Agentic Ops Workspace</div>
                </div>
                <div className="sm:text-right font-mono">
                  <div className="font-bold text-sm">{previewDoc.docNumber}</div>
                  <div className="text-zinc-500">{previewDoc.docType}</div>
                  <div className="mt-1 inline-block px-2 py-0.5 rounded bg-zinc-900 text-white text-[10px]">
                    STATUS: {previewDoc.status}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-zinc-500 uppercase text-[10px] font-semibold">Pihak Terkait</div>
                  <div className="font-bold text-sm mt-0.5">{previewDoc.counterparty}</div>
                </div>
                <div className="sm:text-right">
                  <div className="text-zinc-500 uppercase text-[10px] font-semibold">Tanggal Dokumen</div>
                  <div className="font-mono mt-0.5">{formatDateTimeWib(previewDoc.createdAt)} WIB</div>
                </div>
              </div>

              <p className="text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-lg p-3">
                {previewDoc.summary}
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[460px]">
                  <thead>
                    <tr className="border-b border-zinc-300 text-zinc-500">
                      <th className="py-2">Kode</th>
                      <th className="py-2">Deskripsi Item</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Harga Satuan</th>
                      <th className="py-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {previewDoc.lineItems.map((line) => (
                      <tr key={line.code}>
                        <td className="py-2 font-mono">{line.code}</td>
                        <td className="py-2 font-medium">{line.label}</td>
                        <td className="py-2 text-right font-mono">{line.qty}</td>
                        <td className="py-2 text-right font-mono">{formatIdr(line.unitValueIdr)}</td>
                        <td className="py-2 text-right font-mono font-semibold">
                          {formatIdr(line.subtotalIdr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-zinc-900">
                <div className="text-[11px] text-zinc-500 font-mono break-all">
                  Metadata: {JSON.stringify(previewDoc.metadata)}
                </div>
                <div className="text-right ml-auto">
                  <div className="text-zinc-500 text-[11px]">Total Nilai Dokumen</div>
                  <div className="text-base font-extrabold font-mono">{formatIdr(previewDoc.totalIdr)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
