import { Download, Eye, Printer } from 'lucide-react';
import { useState } from 'react';
import { formatDateTimeWib, formatIdr } from '../lib/formatters';
import type {
  B2BCreditRequest,
  GeneratedDocument,
  PromoCampaign,
  PurchaseOrder,
} from '../types/niagapilot';
import { Dialog } from './Dialog';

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

  const docStates = { DRAFT: 'Draf', FINALIZED: 'Final', VOID: 'Dibatalkan' };
  const creditStates = { PENDING: 'Menunggu tinjauan', APPROVED: 'Disetujui', REJECTED: 'Ditolak' };
  const orderStates = { APPROVED: 'Disetujui', DISPATCHED: 'Dikirim', CANCELLED: 'Dibatalkan' };

  return (
    <>
      <section className="panel panel-pad space-y-4">
        <h2>Dokumen usaha</h2>
        {!documents.length && <p className="muted">Dokumen pembelian, promo, dan kredit akan muncul di sini setelah asisten membuat usulan.</p>}
        {documents.map((doc) => (
          <div key={doc.id} className="section-heading gap-3 border-t pt-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <strong>{doc.docNumber}</strong>
                <span className={`tag ${doc.status === 'FINALIZED' ? 'positive' : doc.status === 'VOID' ? 'negative' : 'warning'}`}>
                  {docStates[doc.status]}
                </span>
              </div>
              <h3 className="mt-2">{doc.title}</h3>
              <p className="muted">{doc.counterparty} · {formatDateTimeWib(doc.createdAt)} WIB</p>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <strong className="mr-2">{formatIdr(doc.totalIdr)}</strong>
              <button className="btn" onClick={() => setPreviewDoc(doc)}><Eye size={17} />Pratinjau</button>
              <button className="btn-icon" title="Unduh JSON" aria-label={`Unduh ${doc.docNumber} sebagai JSON`}
                onClick={() => downloadJsonDoc(doc)}><Download size={18} /></button>
            </div>
          </div>
        ))}
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="panel panel-pad space-y-4">
          <h2>Pesanan pembelian</h2>
          {!purchaseOrders.length && <p className="muted">Belum ada pesanan yang disetujui.</p>}
          {purchaseOrders.map((po) => (
            <div key={po.id} className="border-t pt-4 space-y-1">
              <div className="section-heading"><strong>{po.poNumber}</strong><span className="tag">{orderStates[po.status]}</span></div>
              <div className="section-heading text-sm">{po.supplierName}<strong>{formatIdr(po.totalIdr)}</strong></div>
              <p className="muted">{po.editedByHuman ? 'Direvisi dan disetujui' : 'Disetujui'} oleh {po.approvedBy}</p>
            </div>
          ))}
        </section>
        <section className="panel panel-pad space-y-4">
          <h2>Promo toko</h2>
          {!promoCampaigns.length && <p className="muted">Belum ada promo yang diterbitkan.</p>}
          {promoCampaigns.map((promo) => (
            <div key={promo.id} className="border-t pt-4 space-y-1">
              <div className="section-heading"><strong>{promo.campaignCode}</strong><span className="tag">{promo.status === 'LIVE' ? 'Aktif' : 'Dibatalkan'}</span></div>
              <h3>{promo.title}</h3>
              <p className="muted">{promo.channels.join(' dan ')} · {promo.quotaUnits} unit · Margin {promo.avgNetMarginPct.toLocaleString('id-ID')}%</p>
              <p className="muted">{promo.editedByHuman ? 'Direvisi dan disetujui' : 'Disetujui'} oleh {promo.approvedBy}</p>
            </div>
          ))}
        </section>
      </div>
      <section className="panel panel-pad space-y-4">
        <h2>Pengajuan kredit reseller</h2>
        {!creditRequests.length && <p className="muted">Belum ada pengajuan kredit.</p>}
        {creditRequests.map((request) => (
          <div key={request.id} className="section-heading gap-3 pt-4 border-t">
            <div>
              <div className="section-heading justify-start">
                <h3>{request.resellerName} · {request.city}</h3>
                <span className="tag">{creditStates[request.status]}</span>
              </div>
              <p className="muted">{request.itemsSummary}</p>
              <p className="muted">{request.historicalOrdersCount} pesanan · {request.latePayments90d} kali terlambat dalam 90 hari</p>
              <p className="muted">Piutang berjalan {formatIdr(request.outstandingArIdr)}</p>
            </div>
            <div className="flex flex-wrap gap-3 items-center">
              <div><strong>{formatIdr(request.requestedAmountIdr)}</strong><p className="muted">Tempo {request.paymentTermsDays} hari</p></div>
              {request.status === 'PENDING' && (
                <button className="btn" onClick={() => onTriggerCreditAudit(request.resellerName)}>Tinjau kredit</button>
              )}
            </div>
          </div>
        ))}
      </section>

      {previewDoc && (
        <Dialog title="Pratinjau dokumen" className="max-w-3xl" onClose={() => setPreviewDoc(null)}>
          <article className="print-document panel-pad space-y-5 text-sm">
            <div className="section-heading">
              <strong>{storeName}</strong>
              <span>{previewDoc.docNumber} · {docStates[previewDoc.status]}</span>
            </div>
            <div>
              <h2>{previewDoc.title}</h2>
              <div className="section-heading muted mt-2">{previewDoc.counterparty}<time>{formatDateTimeWib(previewDoc.createdAt)} WIB</time></div>
            </div>
            <p>{previewDoc.summary}</p>
            <div className="overflow-x-auto">
              <table className="ledger document-items">
                <thead><tr><th>Rincian</th><th>Jumlah</th><th className="text-right">Harga satuan</th><th className="text-right">Subtotal</th></tr></thead>
                <tbody>
                  {previewDoc.lineItems.map((line) => (
                    <tr key={line.code}>
                      <td>{line.label}<p className="muted">{line.code}</p></td><td><span className="sm:hidden print:hidden">Jumlah</span>{line.qty}</td>
                      <td className="text-right"><span className="sm:hidden print:hidden">Harga satuan</span>{formatIdr(line.unitValueIdr)}</td>
                      <td className="text-right font-semibold"><span className="sm:hidden print:hidden">Subtotal</span>{formatIdr(line.subtotalIdr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="section-heading font-bold text-base border-t pt-3">
              Total <span>{formatIdr(previewDoc.totalIdr)}</span>
            </div>
            <details className="print:hidden">
              <summary className="cursor-pointer py-2">Data dokumen</summary>
              <pre>{JSON.stringify(previewDoc.metadata, null, 2)}</pre>
            </details>
          </article>
          <div className="flex flex-wrap justify-end gap-2 border-t p-4 print:hidden">
            <button className="btn" onClick={() => downloadJsonDoc(previewDoc)}><Download size={17} />Unduh JSON</button>
            <button className="btn-primary" onClick={() => window.print()}><Printer size={17} />Cetak</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
