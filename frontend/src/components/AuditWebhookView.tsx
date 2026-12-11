import { Download, Globe } from 'lucide-react';
import { useState } from 'react';
import { apiClient } from '../lib/api';
import { formatTimeWib } from '../lib/formatters';
import type { AuditEvent, WebhookDelivery } from '../types/niagapilot';
import { IconEngineChip, IconGuardrailShield, IconPulseWebhook } from './NiagaIcons';

interface AuditWebhookViewProps {
  auditLogs: AuditEvent[];
  webhooks: WebhookDelivery[];
}

export function AuditWebhookView({ auditLogs, webhooks }: AuditWebhookViewProps) {
  const [filter, setFilter] = useState<string>('ALL');

  const filteredLogs =
    filter === 'ALL' ? auditLogs : auditLogs.filter((l) => l.eventType.includes(filter));

  const eventColor = (type: string) => {
    if (type.includes('REJECTED') || type.includes('DENIED')) {
      return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
    }
    if (type.includes('APPROVED') || type.includes('WEBHOOK')) {
      return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
    }
    if (type.includes('HITL') || type.includes('ADAPTIVE')) {
      return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
    }
    return 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300';
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <section className="xl:col-span-7 glass-card rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-50 flex items-center gap-2">
              <IconGuardrailShield className="w-4 h-4 text-emerald-400" />
              Audit Trail Tak Terubah (Human &amp; Agent Trace)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Rekam jejak lengkap pemecahan tugas, tool calls, keputusan HITL, penolakan RBAC, dan revisi parameter.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href={apiClient.getAuditExportUrl('csv')}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 transition"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </a>
            <a
              href={apiClient.getAuditExportUrl('json')}
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 transition"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </a>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: 'Semua' },
            { id: 'HITL', label: 'HITL & Keputusan' },
            { id: 'TOOL', label: 'Tool Calls' },
            { id: 'WEBHOOK', label: 'Webhooks' },
            { id: 'RBAC', label: 'RBAC Denied' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition ${
                filter === btn.id
                  ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                  : 'border-white/[0.07] bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl bg-zinc-900/70 border border-white/[0.06] p-3 text-xs space-y-1.5 animate-fade-in"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${eventColor(log.eventType)}`}>
                    {log.eventType}
                  </span>
                  {log.toolName && (
                    <span className="text-[11px] font-mono text-zinc-400">{log.toolName}</span>
                  )}
                  {log.durationMs !== undefined && (
                    <span className="text-[10px] font-mono text-zinc-500">{log.durationMs}ms</span>
                  )}
                </div>
                <span className="text-[11px] font-mono text-zinc-500">
                  {formatTimeWib(log.timestamp)} WIB
                </span>
              </div>

              <p className="text-zinc-200 leading-relaxed">{log.summary}</p>
              <div className="text-[11px] text-zinc-500">
                Aktor: <span className="text-zinc-300">{log.actorName}</span> ({log.actorRole})
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="xl:col-span-5 glass-card rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <IconPulseWebhook className="w-4 h-4 text-indigo-400" />
              Webhook Execution Inspector
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Bukti nyata pengiriman payload HTTP POST ke Supplier / Marketplace Gateway setelah lolos persetujuan manusia.
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-300 shrink-0">{webhooks.length} terkirim</span>
        </div>

        {webhooks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-400 space-y-2">
            <IconEngineChip className="w-6 h-6 text-zinc-500 mx-auto" />
            <p>
              Belum ada webhook terkirim. Setujui satu Checkpoint di Command Center untuk melihat pengiriman payload JSON nyata beserta HTTP status &amp; latency.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {webhooks.map((wh) => (
              <div
                key={wh.id}
                className="rounded-xl bg-zinc-950/95 border border-white/[0.07] p-3 text-xs space-y-2 animate-fade-in"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-indigo-300">{wh.eventName}</span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      wh.success
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    HTTP {wh.statusCode} • {wh.latencyMs}ms
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 truncate">
                  <Globe className="w-3 h-3 shrink-0" />
                  <span className="truncate">{wh.targetUrl}</span>
                </div>
                <pre className="text-[11px] font-mono bg-zinc-900/90 border border-zinc-800 rounded-lg p-2.5 overflow-x-auto text-emerald-200">
                  {JSON.stringify(wh.payload, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
