import { CircleDollarSign, ClipboardCheck, PackageOpen, Wallet } from 'lucide-react';
import { formatIdr } from '../lib/formatters';
import type { WorkspaceSummary } from '../types/niagapilot';

export function KpiRibbon({ summary }: { summary: WorkspaceSummary }) {
  const metrics = [
    {
      label: 'Kas tersedia', value: formatIdr(summary.availableCashIdr),
      note: `Tagihan ${formatIdr(summary.pendingPayablesIdr)}`, icon: Wallet,
    },
    {
      label: 'Batas belanja aman', value: formatIdr(summary.safeProcurementBudgetIdr),
      note: `Cadangan ${formatIdr(summary.minCashBufferIdr)}`, icon: CircleDollarSign,
    },
    {
      label: 'Stok kritis', value: summary.criticalSkusCount, unit: 'produk',
      note: `${summary.lowSkusCount} produk menipis`, icon: PackageOpen,
    },
    {
      label: 'Perlu persetujuan', value: summary.pendingCheckpointsCount, unit: 'usulan',
      note: summary.pendingCheckpointsCount ? 'Menunggu keputusan' : 'Tidak ada antrean', icon: ClipboardCheck,
    },
  ];

  return (
    <dl aria-label="Ringkasan operasional" className="panel grid grid-cols-2 min-[840px]:grid-cols-4 py-1 sm:py-2">
      {metrics.map(({ label, value, unit, note, icon: Icon }) => (
        <div key={label} className="px-3.5 max-[360px]:px-2.5 sm:px-5 min-[840px]:px-3 xl:px-6 my-3 min-w-0 even:border-l min-[840px]:[&:not(:first-child)]:border-l">
          <dt className="flex items-center gap-2 text-[13px] sm:text-sm text-muted font-medium">
            <Icon size={17} className="text-brand shrink-0 hidden sm:inline min-[840px]:hidden xl:inline" />{label}
          </dt>
          <dd className="mt-2 text-[clamp(1rem,4.3vw,1.6rem)] min-[840px]:text-xl xl:text-[25px] font-bold leading-tight tracking-tight">
            {value}{unit && <span className="text-sm font-medium text-muted tracking-normal ml-1">{unit}</span>}
          </dd>
          <dd className="mt-1.5 text-[13px] sm:text-sm text-muted">{note}</dd>
        </div>
      ))}
    </dl>
  );
}
