import { useState } from 'react';
import { formatIdr, formatShortIdr } from '../lib/formatters';
import type { SkuItem, WorkspaceSummary } from '../types/niagapilot';
import { IconCashTrajectory, IconOmniWarehouse } from './NiagaIcons';

interface AnalyticsForecastViewProps {
  summary: WorkspaceSummary;
  inventory: SkuItem[];
}

export function AnalyticsForecastView({ summary, inventory }: AnalyticsForecastViewProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const points = summary.forecast14Days;

  const maxCash = Math.max(
    summary.minCashBufferIdr * 1.5,
    ...points.flatMap((p) => [p.baselineCashIdr, p.projectedCashIdr])
  );
  const minCash = Math.min(0, ...points.map((p) => p.projectedCashIdr));
  const span = Math.max(1, maxCash - minCash);

  const svgWidth = 720;
  const svgHeight = 250;
  const padX = 56;
  const padY = 24;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const toX = (idx: number) =>
    padX + (idx / Math.max(1, points.length - 1)) * plotW;
  const toY = (val: number) =>
    padY + plotH - ((val - minCash) / span) * plotH;

  const baselinePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.baselineCashIdr).toFixed(1)}`)
    .join(' ');
  const projectedPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.projectedCashIdr).toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${projectedPath} L ${toX(points.length - 1).toFixed(1)} ${(padY + plotH).toFixed(1)} L ${toX(0).toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';
  const safetyY = toY(summary.minCashBufferIdr);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  const slowMoving = inventory.filter((s) => s.healthStatus === 'SLOW_MOVING');
  const sampleSlowSku = slowMoving[0] || inventory[inventory.length - 1];
  const discountScenarios = [5, 10, 15, 20, 25, 30].map((pct) => {
    const promoPrice = Math.round((sampleSlowSku.sellingPriceIdr * (100 - pct)) / 100 / 500) * 500;
    const netMarginPct = Number(
      (((promoPrice - sampleSlowSku.unitCostIdr) / promoPrice) * 100).toFixed(1)
    );
    return { pct, promoPrice, netMarginPct };
  });

  return (
    <div className="space-y-4">
      <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-50 flex items-center gap-2">
              <IconCashTrajectory className="w-4 h-4 text-emerald-400" />
              Proyeksi Arus Kas 14 Hari (Baseline vs Komitmen Agen)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Memvisualisasikan dampak PO tertunda/disetujui terhadap likuiditas harian dan garis batas aman kas ({formatIdr(summary.minCashBufferIdr)}).
            </p>
          </div>

          {activePoint && (
            <div className="rounded-xl bg-zinc-900/90 border border-white/[0.08] px-3 py-2 text-xs font-mono space-y-0.5 w-full sm:w-auto">
              <div className="text-zinc-400">{activePoint.label}</div>
              <div className="text-indigo-300">Baseline: {formatIdr(activePoint.baselineCashIdr)}</div>
              <div className="text-emerald-300">Proyeksi: {formatIdr(activePoint.projectedCashIdr)}</div>
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto pb-1">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full min-w-[520px] h-64">
            <defs>
              <linearGradient id="cashAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const val = minCash + span * t;
              const y = toY(val);
              return (
                <g key={t}>
                  <line x1={padX} y1={y} x2={svgWidth - padX} y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                  <text x={4} y={y + 4} fill="#71717A" fontSize="10" fontFamily="JetBrains Mono">
                    {formatShortIdr(val)}
                  </text>
                </g>
              );
            })}

            <line
              x1={padX}
              y1={safetyY}
              x2={svgWidth - padX}
              y2={safetyY}
              stroke="#F59E0B"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text x={svgWidth - padX - 118} y={safetyY - 6} fill="#FBBF24" fontSize="10" fontFamily="JetBrains Mono">
              Safety Buffer Floor
            </text>

            {areaPath && <path d={areaPath} fill="url(#cashAreaGrad)" />}

            <path
              d={baselinePath}
              fill="none"
              stroke="#818CF8"
              strokeWidth="2.2"
              strokeDasharray="4 3"
            />

            <path
              d={projectedPath}
              fill="none"
              stroke="#10B981"
              strokeWidth="3"
              strokeDasharray="1200"
              className="animate-draw-line"
            />

            {hoveredIdx !== null && (
              <line
                x1={toX(hoveredIdx)}
                y1={padY}
                x2={toX(hoveredIdx)}
                y2={padY + plotH}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1"
              />
            )}

            {points.map((p, idx) => (
              <g
                key={p.day}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {hoveredIdx === idx && (
                  <circle cx={toX(idx)} cy={toY(p.projectedCashIdr)} r={10} fill="rgba(16,185,129,0.22)" />
                )}
                <circle
                  cx={toX(idx)}
                  cy={toY(p.projectedCashIdr)}
                  r={hoveredIdx === idx ? 5 : 3.5}
                  fill="#10B981"
                />
                <text
                  x={toX(idx)}
                  y={svgHeight - 4}
                  textAnchor="middle"
                  fill="#71717A"
                  fontSize="10"
                  fontFamily="JetBrains Mono"
                >
                  {p.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-500 inline-block" /> Proyeksi Setelah Komitmen PO
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-indigo-400 inline-block" /> Baseline Tanpa PO Baru
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Batas Aman Kas ({formatIdr(summary.minCashBufferIdr)})
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <IconOmniWarehouse className="w-4 h-4 text-indigo-400" />
            Ketahanan Stok per SKU (Days of Cover)
          </h3>
          <div className="space-y-2.5">
            {inventory.map((sku) => {
              const pct = Math.min(100, Math.round((sku.daysUntilStockout / 60) * 100));
              return (
                <div key={sku.id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-200 font-medium truncate">{sku.name}</span>
                    <span className="font-mono text-zinc-400 shrink-0">{sku.daysUntilStockout} hari</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        sku.healthStatus === 'CRITICAL'
                          ? 'bg-rose-500'
                          : sku.healthStatus === 'LOW'
                            ? 'bg-amber-400'
                            : sku.healthStatus === 'SLOW_MOVING'
                              ? 'bg-indigo-500'
                              : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-zinc-100">
            Kurva Sensitivitas Diskon vs Margin ({sampleSlowSku.sku})
          </h3>
          <p className="text-xs text-zinc-400">
            Menunjukkan mengapa promo di atas batas kebijakan wajib melewati Human-in-the-Loop Gate agar margin bersih tetap sehat.
          </p>
          <div className="space-y-2">
            {discountScenarios.map((row) => (
              <div
                key={row.pct}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-900/70 border border-white/[0.06] px-3 py-2.5 text-xs"
              >
                <span className="font-mono font-bold text-indigo-300">Diskon {row.pct}%</span>
                <span className="font-mono text-zinc-300">{formatIdr(row.promoPrice)}</span>
                <span
                  className={`font-mono font-bold ${
                    row.netMarginPct < 20 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  Margin {row.netMarginPct}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
