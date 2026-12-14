import { Check, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DemoAccount, PolicyConfig } from '../types/niagapilot';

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
    setStatusMsg(null);
  }, [policy, activeAccount.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSavePolicy(form);
      setStatusMsg({ type: 'ok', text: 'Aturan persetujuan disimpan.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memperbarui kebijakan.',
      });
    } finally {
      setSaving(false);
    }
  }

  const canEdit = activeAccount.role === 'owner_approver';
  const limits = [
    { field: 'autoApprovePoMaxIdr', label: 'Batas pembelian otomatis (Rp)', max: 50000000 },
    { field: 'maxAutoPromoDiscountPct', label: 'Batas diskon otomatis (%)', max: 45 },
    { field: 'minCashBufferIdr', label: 'Batas aman kas (Rp)', max: 100000000 },
    { field: 'requireOwnerRoleAboveIdr', label: 'Perlu persetujuan pemilik di atas (Rp)', max: 100000000 },
  ] as const;

  return (
    <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr] items-start">
      <form className="panel panel-pad space-y-5" onSubmit={handleSubmit}>
        <div>
          <h2>Aturan persetujuan</h2>
          <p className="muted mt-1">Pembelian dan diskon di atas batas otomatis perlu persetujuan. Sisakan kas untuk membayar tagihan toko.</p>
        </div>
        {!canEdit && <p className="warning text-sm rounded-lg p-3">Hanya pemilik usaha yang dapat mengubah aturan.</p>}
        <fieldset className="space-y-4 min-w-0" disabled={saving || !canEdit}>
          <div className="grid sm:grid-cols-2 gap-4">
            {limits.map(({ field, label, max }) => (
              <label className="text-sm font-semibold flex flex-col gap-2 justify-between" key={field}>
                {label}
                <input className="field font-normal" type="number" required min={0} max={max} value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
          <label className="flex items-center gap-3 min-h-11 text-sm cursor-pointer">
            <input type="checkbox" className="size-5 shrink-0" checked={form.requireHumanForB2BCredit}
              onChange={(e) => setForm({ ...form, requireHumanForB2BCredit: e.target.checked })} />
            Wajibkan persetujuan untuk semua kredit reseller
          </label>
          <label className="block text-sm font-semibold border-t pt-4">
            URL webhook eksternal (opsional)
            <input type="url" className="field mt-2 font-normal" value={form.externalWebhookUrl} placeholder="https://"
              onChange={(e) => setForm({ ...form, externalWebhookUrl: e.target.value })} />
            <span className="block muted font-normal mt-2">Jika diisi, data transaksi yang disetujui juga dikirim ke alamat ini. Kosongkan untuk memakai simulasi internal saja.</span>
          </label>
          {canEdit && (
            <button className="btn-primary" type="submit"><Save size={17} />{saving ? 'Menyimpan…' : 'Simpan aturan'}</button>
          )}
        </fieldset>
        {statusMsg && <p role="status" className={statusMsg.type === 'ok' ? 'text-brand' : 'text-danger'}>{statusMsg.text}</p>}
      </form>
      <section className="panel panel-pad space-y-3">
        <h2>Hak akses akun demo</h2>
        <p className="muted">Pilih akun untuk melihat tindakan yang tersedia bagi setiap peran.</p>
        {accounts.map((account) => {
          const active = account.id === activeAccount.id;
          return (
            <button key={account.id} aria-pressed={active} onClick={() => onSelectAccount(account)}
              className={`w-full border rounded-lg p-4 text-left text-sm ${active ? 'border-brand bg-tint' : 'hover:bg-subtle'}`}>
              <span className="flex gap-2 items-center justify-between font-bold">{account.name}{active && <Check size={18} />}</span>
              <span className="block mt-1 text-brand font-semibold">{account.roleLabel}</span>
              <span className="block mt-2 muted">{account.permissionsSummary}</span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
