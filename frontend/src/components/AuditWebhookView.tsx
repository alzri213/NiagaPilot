import { Download, Globe } from 'lucide-react';
import { useState } from 'react';
import { apiClient } from '../lib/api';
import { formatDateTimeWib } from '../lib/formatters';
import type { AuditEvent, WebhookDelivery } from '../types/niagapilot';

interface AuditWebhookViewProps {
  auditLogs: AuditEvent[];
  webhooks: WebhookDelivery[];
}

const eventLabels: Record<string, string> = {
  SYSTEM_RESET: 'Demo diatur ulang',
  AGENT_PLAN: 'Rencana kerja',
  ADAPTIVE_REPLAN: 'Rencana disesuaikan',
  TOOL_CALL: 'Langkah AI',
  HITL_GATE_OPENED: 'Menunggu persetujuan',
  HITL_REJECTED: 'Ditolak',
  HITL_APPROVED: 'Disetujui',
  HITL_AUTO_APPROVED: 'Disetujui otomatis',
  HITL_EDITED_APPROVED: 'Disetujui dengan revisi',
  WEBHOOK_DISPATCHED: 'Pengiriman webhook',
  RBAC_DENIED: 'Akses ditolak',
  POLICY_UPDATED: 'Aturan diubah',
  CHANNEL_SPIKE_SIMULATED: 'Simulasi pesanan',
};

const filters = [
  ['ALL', 'Semua'], ['HITL', 'Keputusan'], ['TOOL', 'Langkah AI'],
  ['WEBHOOK', 'Webhook'], ['RBAC', 'Akses ditolak'],
];

export function AuditWebhookView({ auditLogs, webhooks }: AuditWebhookViewProps) {
  const [filter, setFilter] = useState<string>('ALL');

  const filteredLogs =
    filter === 'ALL' ? auditLogs : auditLogs.filter((l) => l.eventType.includes(filter));

  return (
    <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr] items-start [overflow-wrap:anywhere]">
      <section className="panel panel-pad space-y-4">
        <div className="section-heading">
          <h2>Catatan aktivitas</h2>
          <div className="flex gap-2">
            {(['csv', 'json'] as const).map((format) => (
              <a key={format} className="btn" href={apiClient.getAuditExportUrl(format)} download>
                <Download size={17} />{format.toUpperCase()}
              </a>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter aktivitas">
          {filters.map(([value, label]) => (
            <button key={value} className="tab" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
          ))}
        </div>
        {!filteredLogs.length && <p className="muted">Belum ada aktivitas dalam kategori ini.</p>}
        {filteredLogs.map((log) => {
          const tone = /REJECTED|DENIED/.test(log.eventType) ? 'negative'
            : log.eventType.includes('APPROVED') ? 'positive' : log.eventType === 'HITL_GATE_OPENED' ? 'warning' : '';
          return (
            <article key={log.id} className="text-sm border-t pt-4">
              <div className="section-heading">
                <span className={`tag ${tone}`}>{eventLabels[log.eventType] ?? log.eventType}</span>
                <time className="muted">{formatDateTimeWib(log.timestamp)} WIB</time>
              </div>
              <p className="mt-2 leading-relaxed">{log.summary}</p>
              <p className="muted mt-1">{log.actorName}{log.toolName && ` · ${log.toolName}`}{log.durationMs != null && ` · ${log.durationMs} ms`}</p>
              <details className="space-y-2">
                <summary className="text-brand font-semibold cursor-pointer py-2.5">Detail aktivitas</summary>
                <p>{log.eventType} · {log.actorRole}</p>
                {log.runId && <p className="muted">ID tugas {log.runId}</p>}
                {log.beforeData != null && <><h3>Sebelum</h3><pre>{JSON.stringify(log.beforeData, null, 2)}</pre></>}
                {log.afterData != null && <><h3>Sesudah</h3><pre>{JSON.stringify(log.afterData, null, 2)}</pre></>}
                {log.metadata && <pre>{JSON.stringify(log.metadata, null, 2)}</pre>}
              </details>
            </article>
          );
        })}
      </section>
      <section className="panel panel-pad space-y-4">
        <h2 className="flex gap-2 items-center"><Globe size={20} />Pengiriman webhook</h2>
        {!webhooks.length && <p className="muted">Bukti pengiriman akan muncul setelah transaksi disetujui.</p>}
        {webhooks.map((delivery) => (
          <article key={delivery.id} className="border-t pt-4 text-sm">
            <div className="section-heading">
              <span className={`tag ${delivery.success ? 'positive' : 'negative'}`}>{delivery.success ? 'Berhasil' : 'Gagal'} · {delivery.statusCode}</span>
              <span className="muted">{delivery.latencyMs} ms</span>
            </div>
            <p className="font-semibold mt-2">{delivery.mode === 'builtin_inbox' ? 'Simulasi internal' : 'Pengiriman eksternal'}</p>
            <p className="muted">{delivery.eventName} · {formatDateTimeWib(delivery.timestamp)} WIB</p>
            <p className="muted">{delivery.targetUrl}</p>
            <details className="space-y-2">
              <summary className="text-brand cursor-pointer py-2.5 font-semibold">Data pengiriman</summary>
              <h3>Data terkirim</h3><pre>{JSON.stringify(delivery.payload, null, 2)}</pre>
              <h3>Respons</h3><pre>{JSON.stringify(delivery.responseBody, null, 2)}</pre>
            </details>
          </article>
        ))}
      </section>
    </div>
  );
}
