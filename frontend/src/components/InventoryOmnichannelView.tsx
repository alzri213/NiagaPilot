import { Coffee, Cookie, Package, PackageSearch, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { formatIdr, formatTimeWib } from '../lib/formatters';
import type { ChannelOrder, SkuItem } from '../types/niagapilot';

interface InventoryOmnichannelViewProps {
  inventory: SkuItem[];
  channelOrders: ChannelOrder[];
  readOnly: boolean;
  onSimulateSpike: (channel: 'Shopee' | 'Tokopedia' | 'POS Kasir') => Promise<void>;
  onAskAgentAudit: (prompt: string) => void;
}

const products = { Coffee, Packaging: ShoppingBag, Snack: Cookie, Bundle: Package };
const status = {
  CRITICAL: ['Kritis', 'negative'],
  LOW: ['Menipis', 'warning'],
  HEALTHY: ['Aman', 'positive'],
  SLOW_MOVING: ['Lambat terjual', ''],
};

type StockTableProps = Pick<InventoryOmnichannelViewProps, 'inventory' | 'onAskAgentAudit'> & {
  compact?: boolean;
};

export function StockTable({ inventory, compact, onAskAgentAudit }: StockTableProps) {
  if (!inventory.length) return <p className="muted panel-pad">Tidak ada produk yang perlu diperiksa.</p>;

  return (
    <table className="ledger block md:table">
      <thead className="hidden md:table-header-group">
        <tr>
          <th>Produk</th><th className="text-right">Stok</th>
          <th className="text-right">Terjual/hari</th><th className="text-right">Cukup untuk</th>
          <th>Status</th><th className="text-right">Tindakan</th>
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {inventory.map((item) => {
          const Icon = products[item.category];
          const [label, tone] = status[item.healthStatus];
          const promo = item.healthStatus === 'SLOW_MOVING';
          const instruction = promo
            ? `Simulasikan promo diskon 20% untuk SKU ${item.sku} agar stok cepat terjual tanpa rugi.`
            : `Cek kebutuhan restock untuk SKU ${item.sku} dan siapkan pesanan pembelian sesuai anggaran aman.`;
          return (
            <tr key={item.id} className="stock-row">
              <td className="col-span-3">
                <div className="flex items-center gap-3">
                  <span className="hidden xl:flex shrink-0 items-center justify-center rounded-lg bg-subtle size-10 text-muted">
                    <Icon size={20} />
                  </span>
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div className="muted">{item.sku}{item.promoDiscountPct > 0 && ` · Diskon ${item.promoDiscountPct}%`}</div>
                  </div>
                </div>
                {!compact && (
                  <details className="mt-1 text-muted">
                    <summary className="cursor-pointer font-medium py-2.5 text-brand">Harga dan kanal</summary>
                    <p>Modal {formatIdr(item.unitCostIdr)} · Jual {formatIdr(item.sellingPriceIdr)}</p>
                    <p>Shopee {item.channelSplit.shopee}% · Tokopedia {item.channelSplit.tokopedia}% · Kasir {item.channelSplit.pos}%</p>
                    <p>Pesan kembali saat tersisa {item.reorderPoint} unit</p>
                  </details>
                )}
              </td>
              <td className="md:text-right"><span className="block md:hidden muted">Stok</span>
                <strong>{item.stock}</strong> unit
              </td>
              <td className="md:text-right"><span className="block md:hidden muted">Terjual/hari</span>
                {item.dailyVelocity.toLocaleString('id-ID')}
              </td>
              <td className="md:text-right"><span className="block md:hidden muted">Cukup untuk</span>
                {item.daysUntilStockout.toLocaleString('id-ID')} hari
              </td>
              <td className="col-span-2"><span className={`tag ${tone}`}>{label}</span></td>
              <td className="text-right">
                <button className="btn-quiet whitespace-nowrap" aria-label={`${promo ? 'Buat promo' : 'Isi ulang'} ${item.name}`}
                  onClick={() => onAskAgentAudit(instruction)}>{promo ? 'Buat promo' : 'Isi ulang'}</button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function InventoryOmnichannelView({
  inventory, channelOrders, readOnly, onSimulateSpike, onAskAgentAudit,
}: InventoryOmnichannelViewProps) {
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState('');

  async function triggerSpike(channel: 'Shopee' | 'Tokopedia' | 'POS Kasir') {
    setError('');
    setSimulating(true);
    try {
      await onSimulateSpike(channel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulasi gagal dijalankan.');
    } finally {
      setSimulating(false);
    }
  }

  return (
    <>
      <section className="panel overflow-hidden">
        <div className="section-heading panel-pad">
          <h2>Stok produk ({inventory.length})</h2>
          <button className="btn-primary" onClick={() => onAskAgentAudit('Periksa stok semua produk dan siapkan usulan pembelian sesuai anggaran.')}>
            <PackageSearch size={18} />Periksa semua stok
          </button>
        </div>
        <StockTable inventory={inventory} onAskAgentAudit={onAskAgentAudit} />
      </section>
      <section className="panel panel-pad">
        <div className="section-heading gap-3">
          <div><h2>Pesanan terbaru</h2><p className="muted">{readOnly ? 'Akun auditor hanya dapat melihat pesanan.' : 'Simulasikan lonjakan pesanan untuk melihat perubahan stok.'}</p></div>
          <div className="flex flex-wrap gap-2">
            {(['Shopee', 'Tokopedia', 'POS Kasir'] as const).map((name) => (
              <button key={name} className="btn" disabled={simulating || readOnly}
                aria-label={`Simulasikan pesanan ${name}`} onClick={() => void triggerSpike(name)}>{name}</button>
            ))}
          </div>
        </div>
        {error && <p role="alert" className="text-danger my-3">{error}</p>}
        <ul className="mt-4 text-sm">
          {!channelOrders.length && <li className="muted">Belum ada pesanan masuk.</li>}
          {channelOrders.map((order) => (
            <li key={order.id} className="section-heading border-t py-3">
              <div>
                <p className="font-semibold">{order.productName} × {order.qty}</p>
                <p className="muted">{order.channel} · {order.orderNumber} · {formatTimeWib(order.createdAt)} WIB</p>
              </div>
              <strong>{formatIdr(order.totalIdr)}</strong>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
