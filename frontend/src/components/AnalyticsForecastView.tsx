import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { formatIdr, formatShortIdr } from '../lib/formatters';
import type { SkuItem, WorkspaceSummary } from '../types/niagapilot';

interface AnalyticsForecastViewProps {
  summary: WorkspaceSummary;
  inventory: SkuItem[];
}

export function CashForecast({ summary, onDetails }: {
  summary: WorkspaceSummary;
  onDetails?: () => void;
}) {
  const [period, setPeriod] = useState(14);
  const [selection, setSelection] = useState<number | null>(null);
  const points = summary.forecast14Days.slice(0, period);
  if (!points.length) return <p className="panel panel-pad">Belum tersedia proyeksi kas.</p>;

  const compare = points.some((p) => p.baselineCashIdr !== p.projectedCashIdr);
  const amounts = points.flatMap((p) => [p.baselineCashIdr, p.projectedCashIdr]);
  const floor = summary.minCashBufferIdr;
  const low = Math.min(...amounts, onDetails ? Infinity : floor);
  const high = Math.max(...amounts, onDetails ? -Infinity : floor);
  const step = Math.max(1, Math.ceil((high - low) / 4 / 1_000_000)) * 1_000_000;
  const minimum = Math.floor(low / step) * step;
  const maximum = Math.max(minimum + step * 2, Math.ceil(high / step) * step);
  const ticks = Array.from({ length: Math.round((maximum - minimum) / step) + 1 }, (_, i) => maximum - i * step);
  const x = (index: number) => index * 100 / Math.max(1, points.length - 1);
  const y = (amount: number) => (maximum - amount) * 100 / (maximum - minimum);
  const line = (field: 'baselineCashIdr' | 'projectedCashIdr') =>
    points.map((point, index) => `${x(index)},${y(point[field])}`).join(' ');
  const selected = selection === null ? undefined : points[selection];
  const current = selected ?? points[points.length - 1];

  return (
    <section className="panel panel-pad flex flex-col gap-4">
      <div className="section-heading">
        <h2>Proyeksi arus kas</h2>
        {onDetails ? (
          <select aria-label="Rentang proyeksi" className="rounded-lg border px-2 py-2 bg-panel text-sm font-medium"
            value={period} onChange={(event) => { setPeriod(Number(event.target.value)); setSelection(null); }}>
            <option value="7">7 hari</option><option value="14">14 hari</option>
          </select>
        ) : <span className="text-muted text-sm">14 hari ke depan</span>}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <strong className="text-2xl font-bold tracking-tight">{formatIdr(current.projectedCashIdr)}</strong>
        <span className="muted">{`Hari ke-${current.day}`}</span>
        {compare && <span className="muted">Tanpa pesanan baru {formatIdr(current.baselineCashIdr)}</span>}
      </div>
      <div className="relative ml-[4.9rem] mr-3 mb-6 mt-2 flex-1 min-h-[156px] sm:min-h-[178px]">
        {ticks.map((tick) => (
          <div key={tick} className="absolute inset-x-0 border-t border-dashed" style={{ top: `${y(tick)}%` }}>
            <span className="absolute right-full pr-3 -translate-y-1/2 whitespace-nowrap text-xs text-muted">{formatShortIdr(tick)}</span>
          </div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <polygon points={`0,100 ${line('projectedCashIdr')} 100,100`} fill="var(--chart)" fillOpacity=".09" />
          {compare && <polyline points={line('baselineCashIdr')} stroke="var(--neutral-chart)" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" fill="none" />}
          {floor >= minimum && floor <= maximum && (
            <line x1="0" x2="100" y1={y(floor)} y2={y(floor)} stroke="var(--warning)" strokeDasharray="5 5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          )}
          <polyline points={line('projectedCashIdr')} stroke="var(--chart)" strokeWidth="2.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none" />
        </svg>
        {points.map((point, index) => (
          <div key={point.day} className="absolute h-full" style={{ left: `${x(index)}%` }}>
            {point === current && (
              <span className="absolute size-3.5 bg-panel border-[3px] border-[var(--chart)] rounded-full -translate-x-1/2 -translate-y-1/2"
                style={{ top: `${y(point.projectedCashIdr)}%` }} />
            )}
            {(index % (period === 7 ? 2 : 3) === 0 && index < points.length - 2 || index === points.length - 1) && (
              <span className="absolute -bottom-7 whitespace-nowrap -translate-x-1/2 text-xs text-muted">{point.label}</span>
            )}
          </div>
        ))}
        <input type="range" min={0} max={points.length - 1} value={selection ?? points.length - 1}
          aria-label="Pilih hari proyeksi kas"
          aria-valuetext={`${current.label}, ${formatIdr(current.projectedCashIdr)}`}
          className="absolute inset-0 size-full opacity-0 cursor-crosshair peer"
          onChange={(e) => setSelection(Number(e.target.value))}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return;
            const box = e.currentTarget.getBoundingClientRect();
            setSelection(Math.round((e.clientX - box.left) / box.width * (points.length - 1)));
          }}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setSelection(null); }}
          onBlur={() => setSelection(null)}
        />
        <div className="pointer-events-none absolute -inset-2 rounded-lg peer-focus-visible:outline peer-focus-visible:outline-brand" />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 items-center text-[13px] text-muted min-h-8">
        <span className="flex gap-2 items-center"><span className="w-5 h-[3px] bg-[var(--chart)] rounded" />Proyeksi kas</span>
        {compare && <span className="flex gap-2 items-center"><span className="w-5 border-t-2 border-dashed border-[var(--neutral-chart)]" />Tanpa pesanan baru</span>}
        {floor >= minimum && floor <= maximum && <span className="flex gap-2 items-center"><span className="w-5 border-t-2 border-dashed border-warning" />Batas aman {formatIdr(floor)}</span>}
        {onDetails && <button className="btn-quiet ml-auto -my-1.5" onClick={onDetails}>Lihat rincian <ChevronRight size={16} /></button>}
      </div>
    </section>
  );
}

export function AnalyticsForecastView({ summary, inventory }: AnalyticsForecastViewProps) {
  const product = inventory.find((item) => item.healthStatus === 'SLOW_MOVING') ?? inventory[0];
  return (
    <div className="space-y-5">
      <CashForecast summary={summary} />
      <div className="grid xl:grid-cols-2 gap-5">
        <section className="panel panel-pad space-y-4">
          <h2>Ketahanan stok</h2>
          {inventory.length === 0 && <p className="muted">Belum ada produk.</p>}
          {inventory.map((sku) => (
            <div key={sku.id} className="space-y-2">
              <div className="flex justify-between gap-3 text-sm">
                <span>{sku.name}</span>
                <strong className="shrink-0">{sku.daysUntilStockout.toLocaleString('id-ID')} hari</strong>
              </div>
              <div className="h-2 bg-subtle rounded">
                <div className={`h-full rounded ${sku.healthStatus === 'CRITICAL' ? 'bg-danger' : sku.healthStatus === 'LOW' ? 'bg-warning' : 'bg-brand'}`}
                  style={{ width: `${Math.min(100, sku.daysUntilStockout / 60 * 100)}%` }} />
              </div>
            </div>
          ))}
        </section>
        {product && (
          <section className="panel overflow-hidden">
            <div className="panel-pad">
              <h2>Dampak diskon pada margin</h2>
              <p className="muted mt-1">{product.name}</p>
            </div>
            <table className="ledger">
              <thead><tr><th>Diskon</th><th className="text-right">Harga jual</th><th className="text-right">Margin</th></tr></thead>
              <tbody>
                {[5, 10, 15, 20, 25, 30].map((discount) => {
                  const price = Math.round(product.sellingPriceIdr * (100 - discount) / 100 / 500) * 500;
                  const margin = price ? (price - product.unitCostIdr) / price * 100 : 0;
                  return (
                    <tr key={discount}>
                      <td>{discount}%</td><td className="text-right">{formatIdr(price)}</td>
                      <td className={`text-right font-semibold ${margin < 20 ? 'text-danger' : 'text-brand'}`}>{margin.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </div>
  );
}
