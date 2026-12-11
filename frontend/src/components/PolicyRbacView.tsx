import { Check, Save, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatIdr } from '../lib/formatters';
import type { DemoAccount, PolicyConfig } from '../types/niagapilot';
import { IconGuardrailShield, IconRoleBadge } from './NiagaIcons';

interface PolicyRbacViewProps {
  policy: PolicyConfig;
  accounts: DemoAccount[];
  activeAccount: DemoAccount;
  onSelectAccount: (acc: DemoAccount) => void;
  onSavePolicy: (policy: PolicyConfig) => Promise<void>;
}

export function PolicyRbacView({
  policy,
  accounts,
  activeAccount,
  onSelectAccount,
  onSavePolicy,
}: PolicyRbacViewProps) {
  const [form, setForm] = useState<PolicyConfig>(policy);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setForm(policy);
  }, [policy]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSavePolicy(form);
      setStatusMsg({ type: 'ok', text: 'Kebijakan HITL berhasil disimpan ke backend.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memperbarui kebijakan.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      <section className="xl:col-span-7 glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-zinc-50 flex items-center gap-2">
            <IconGuardrailShield className="w-4 h-4 text-emerald-400" />
            Konfigurator Kebijakan Guardrail &amp; Batas Otonomi HITL
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Atur batas nilai transaksi yang dapat dieksekusi otomatis oleh agen AI versus yang wajib dihentikan di Gerbang Persetujuan Manusia.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-zinc-300 font-medium">Maks. Auto-Approve PO (IDR)</span>
              <input
                type="number"
                step={100000}
                min={0}
                value={form.autoApprovePoMaxIdr}
                onChange={(e) => setForm({ ...form, autoApprovePoMaxIdr: Number(e.target.value) })}
                className="w-full font-mono px-3 py-2 rounded-xl bg-zinc-950 border border-white/[0.08] focus:border-emerald-500/60 focus:outline-none text-zinc-100"
              />
              <span className="text-[11px] text-zinc-500">
                PO di atas {formatIdr(form.autoApprovePoMaxIdr)} wajib HITL Gate.
              </span>
            </label>

            <label className="space-y-1 block">
              <span className="text-zinc-300 font-medium">Minimum Safety Cash Buffer (IDR)</span>
              <input
                type="number"
                step={500000}
                min={0}
                value={form.minCashBufferIdr}
                onChange={(e) => setForm({ ...form, minCashBufferIdr: Number(e.target.value) })}
                className="w-full font-mono px-3 py-2 rounded-xl bg-zinc-950 border border-white/[0.08] focus:border-emerald-500/60 focus:outline-none text-zinc-100"
              />
              <span className="text-[11px] text-zinc-500">
                Jika terlampaui, agen otomatis memicu Adaptive Re-planning.
              </span>
            </label>

            <label className="space-y-1 block">
              <span className="text-zinc-300 font-medium">Maks. Diskon Promo Tanpa HITL (%)</span>
              <input
                type="number"
                min={0}
                max={45}
                value={form.maxAutoPromoDiscountPct}
                onChange={(e) =>
                  setForm({ ...form, maxAutoPromoDiscountPct: Number(e.target.value) })
                }
                className="w-full font-mono px-3 py-2 rounded-xl bg-zinc-950 border border-white/[0.08] focus:border-emerald-500/60 focus:outline-none text-zinc-100"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-zinc-300 font-medium">Batas Wajib Peran Owner (IDR)</span>
              <input
                type="number"
                step={250000}
                min={0}
                value={form.requireOwnerRoleAboveIdr}
                onChange={(e) =>
                  setForm({ ...form, requireOwnerRoleAboveIdr: Number(e.target.value) })
                }
                className="w-full font-mono px-3 py-2 rounded-xl bg-zinc-950 border border-white/[0.08] focus:border-emerald-500/60 focus:outline-none text-zinc-100"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl bg-zinc-900/70 border border-white/[0.07] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.requireHumanForB2BCredit}
              onChange={(e) => setForm({ ...form, requireHumanForB2BCredit: e.target.checked })}
              className="accent-emerald-500 w-4 h-4 shrink-0"
            />
            <span className="text-zinc-200">
              Wajibkan Gerbang HITL untuk seluruh otorisasi kredit/tempo Reseller B2B
            </span>
          </label>

          <label className="space-y-1 block">
            <span className="text-zinc-300 font-medium">
              External Webhook Target URL (Opsional — mis. Webhook.site / Discord)
            </span>
            <input
              type="url"
              value={form.externalWebhookUrl}
              onChange={(e) => setForm({ ...form, externalWebhookUrl: e.target.value })}
              placeholder="https://webhook.site/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              className="w-full font-mono px-3 py-2 rounded-xl bg-zinc-950 border border-white/[0.08] focus:border-emerald-500/60 focus:outline-none text-zinc-100 placeholder:text-zinc-600"
            />
            <span className="text-[11px] text-zinc-500">
              Selain ke Inbox Simulator internal, webhook juga akan ditembakkan secara HTTP POST nyata ke URL ini saat aksi disetujui.
            </span>
          </label>

          {statusMsg && (
            <div
              className={`rounded-xl px-3 py-2 border flex items-center gap-2 animate-fade-in ${
                statusMsg.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              }`}
            >
              {statusMsg.type === 'ok' ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 font-bold hover:brightness-110 active:scale-[0.98] disabled:opacity-50 transition"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Kebijakan HITL'}</span>
          </button>
        </form>
      </section>

      <section className="xl:col-span-5 glass-card rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div>
          <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <IconRoleBadge className="w-4 h-4 text-indigo-400" />
            Matriks Kontrol Akses (RBAC Backend)
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Uji penegakan otorisasi backend (`403 Forbidden`) dengan berpindah antar akun demo di bawah ini.
          </p>
        </div>

        <div className="space-y-2.5">
          {accounts.map((acc) => {
            const active = acc.id === activeAccount.id;
            return (
              <div
                key={acc.id}
                className={`rounded-xl p-3 border text-xs space-y-1.5 transition ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-white/[0.07] bg-zinc-900/60 hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-zinc-100">{acc.name}</div>
                    <div className="font-mono text-[11px] text-indigo-300">{acc.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectAccount(acc)}
                    className={`px-3 py-1 rounded-lg font-semibold transition ${
                      active
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                    }`}
                  >
                    {active ? 'Aktif' : 'Pilih'}
                  </button>
                </div>
                <p className="text-zinc-400">{acc.permissionsSummary}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
