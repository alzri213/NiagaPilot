import { useState } from 'react';
import { formatIdr, formatTimeWib } from '../lib/formatters';
import type { ChannelOrder, SkuItem } from '../types/niagapilot';
import {
  IconAgentBrain,
  IconCashTrajectory,
  IconFlashSpike,
  IconOmniWarehouse,
} from './NiagaIcons';

interface InventoryOmnichannelViewProps {
  inventory: SkuItem[];
  channelOrders: ChannelOrder[];
  onSimulateSpike: (channel: 'Shopee' | 'Tokopedia' | 'POS Kasir') => Promise<void>;
  onAskAgentAudit: (prompt: string) => void;
}

export function InventoryOmnichannelView({
  inventory,
  channelOrders,
  onSimulateSpike,
  onAskAgentAudit,
}: InventoryOmnichannelViewProps) {
  const [simulating, setSimulating] = useState(false);

  async function triggerSpike(channel: 'Shopee' | 'Tokopedia' | 'POS Kasir') {
    if (simulating) return;
    setSimulating(true);
    try {
      await onSimulateSpike(channel);
    } finally {
      setSimulating(false);
    }
  }

  const badgeStyle: Record<SkuItem['healthStatus'], string> = {
    CRITICAL: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    LOW: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    HEALTHY: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    SLOW_MOVING: 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300',
  };

  const barColor = (status: SkuItem['healthStatus']) =>
    status === 'CRITICAL'
      ? 'bg-rose-500'
      : status === 'LOW'
        ? 'bg-amber-400'
        : status === 'SLOW_MOVING'
          ? 'bg-indigo-400'
          : 'bg-emerald-500';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      {/* Left: SKU Stock & Days of Cover */}
      <section className="xl:col-span-8 glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-zinc-50">
              Inventori Gudang &amp; Distribusi Kanal Omnichannel
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Setiap pesanan masuk di Shopee, Tokopedia, atau POS otomatis mengurangi stok gudang dan memicu ulang status risiko stok.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAgentAudit(
                'Audit seluruh SKU kritis setelah pembaruan pesanan terbaru dan buatkan Purchase Order restock yang aman bagi kas.'
              )
            }
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/30 transition"
          >
            <IconAgentBrain className="w-4 h-4" />
            <span>Kirim ke Agen AI</span>
          </button>
        </div>

        {/* Mobile Stacked Cards (< md) */}
        <div className="md:hidden space-y-2.5">
          {inventory.map((item) => {
            const barWidth = Math.min(100, Math.round((item.daysUntilStockout / 30) * 100));
            return (
              <div
                key={item.id}
                className="rounded-xl bg-zinc-900/70 border border-white/[0.07] p-3.5 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-zinc-100">{item.name}</div>
                    <div className="font-mono text-[11px] text-zinc-500 mt-0.5">{item.sku}</div>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                      badgeStyle[item.healthStatus]
                    }`}
                  >
                    {item.healthStatus}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-zinc-950/70 p-2 font-mono text-[11px]">
                  <div>
                    <div className="text-zinc-500">Stok</div>
                    <div className="font-bold text-zinc-100">{item.stock} pcs</div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Laku/Hari</div>
                    <div className="text-zinc-200">{item.dailyVelocity}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Sisa Hari</div>
                    <div className="text-zinc-200">{item.daysUntilStockout}h</div>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor(item.healthStatus)}`}
                    style={{ width: `${Math.max(8, barWidth)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-[10px] text-zinc-400">
                    S:{item.channelSplit.shopee}% / T:{item.channelSplit.tokopedia}% / P:{item.channelSplit.pos}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAgentAudit(
                        item.healthStatus === 'SLOW_MOVING'
                          ? `Simulasikan promo diskon 20% untuk SKU ${item.sku} agar stok cepat berputar tanpa rugi.`
                          : `Cek kebutuhan restock untuk ${item.sku} dan susun PO ke supplier dengan menjaga buffer kas aman.`
                      )
                    }
                    className="text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 text-zinc-200"
                  >
                    {item.healthStatus === 'SLOW_MOVING' ? 'Promo AI' : 'Restock AI'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Rich Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-zinc-400">
                <th className="py-2.5 pr-3">Produk &amp; SKU</th>
                <th className="py-2.5 pr-3">Stok</th>
                <th className="py-2.5 pr-3">Burn Rate</th>
                <th className="py-2.5 pr-3">Sisa Hari</th>
                <th className="py-2.5 pr-3">Kanal (%)</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {inventory.map((item) => {
                const barWidth = Math.min(100, Math.round((item.daysUntilStockout / 30) * 100));
                return (
                  <tr key={item.id} className="hover:bg-white/[0.03] transition">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-zinc-100 flex items-center gap-1.5">
                        <span>{item.name}</span>
                        {item.promoDiscountPct > 0 && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            PROMO -{item.promoDiscountPct}%
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500">
                        {item.sku} • Modal {formatIdr(item.unitCostIdr)} • Jual {formatIdr(item.sellingPriceIdr)}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold text-zinc-100">
                      {item.stock} pcs
                    </td>
                    <td className="py-3 pr-3 font-mono text-zinc-300">
                      {item.dailyVelocity}/hari
                    </td>
                    <td className="py-3 pr-3 w-28">
                      <div className="font-mono text-[11px] text-zinc-200">
                        {item.daysUntilStockout} hari
                      </div>
                      <div className="w-full h-1.5 bg-zinc-800 rounded-full mt-1 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor(item.healthStatus)}`}
                          style={{ width: `${Math.max(8, barWidth)}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] text-zinc-400">
                      S:{item.channelSplit.shopee}% / T:{item.channelSplit.tokopedia}% / P:{item.channelSplit.pos}%
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-block text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                          badgeStyle[item.healthStatus]
                        }`}
                      >
                        {item.healthStatus}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onAskAgentAudit(
                            item.healthStatus === 'SLOW_MOVING'
                              ? `Simulasikan promo diskon 20% untuk SKU ${item.sku} agar stok cepat berputar tanpa rugi.`
                              : `Cek kebutuhan restock untuk ${item.sku} dan susun PO ke supplier dengan menjaga buffer kas aman.`
                          )
                        }
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-zinc-700 hover:border-emerald-500/60 hover:text-emerald-300 text-zinc-300 transition"
                      >
                        {item.healthStatus === 'SLOW_MOVING' ? 'Promo AI' : 'Restock AI'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Right: Omnichannel Spike Simulator & Order Feed */}
      <section className="xl:col-span-4 space-y-4">
        <div className="glass-card glass-card-interactive rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <IconFlashSpike className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-zinc-100">Simulator Lonjakan Order</h3>
          </div>
          <p className="text-xs text-zinc-400">
            Uji skenario real-time: simulasikan lonjakan checkout marketplace yang langsung memotong stok database dan menambah kas masuk.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
            <button
              type="button"
              disabled={simulating}
              onClick={() => void triggerSpike('Shopee')}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 font-semibold text-xs hover:bg-amber-500/25 active:scale-[0.98] disabled:opacity-50 transition"
            >
              <IconFlashSpike className="w-4 h-4" />
              <span>{simulating ? 'Menyimulasikan...' : 'Simulasi Flash Spike Shopee'}</span>
            </button>
            <button
              type="button"
              disabled={simulating}
              onClick={() => void triggerSpike('Tokopedia')}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold text-xs hover:bg-emerald-500/20 active:scale-[0.98] disabled:opacity-50 transition"
            >
              <IconCashTrajectory className="w-4 h-4" />
              <span>Simulasi Order Tokopedia</span>
            </button>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <IconOmniWarehouse className="w-4 h-4 text-indigo-400" />
              Feed Order Terbaru
            </h3>
            <span className="text-[11px] font-mono text-zinc-500">{channelOrders.length} tx</span>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {channelOrders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-xl bg-zinc-900/70 border border-white/[0.06] p-2.5 text-xs space-y-1 animate-fade-in"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-indigo-300 font-semibold">{ord.channel}</span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {formatTimeWib(ord.createdAt)}
                  </span>
                </div>
                <div className="text-zinc-200 font-medium">
                  {ord.qty}x {ord.productName}
                </div>
                <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                  <span>{ord.orderNumber}</span>
                  <span className="text-emerald-400 font-semibold">{formatIdr(ord.totalIdr)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
