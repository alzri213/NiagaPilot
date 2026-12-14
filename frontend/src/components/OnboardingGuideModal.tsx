import { useState } from 'react';
import { Dialog } from './Dialog';

const guides = {
  'Alur kerja': [
    ['Pilih tugas atau tulis instruksi', 'Minta asisten memeriksa stok, menyusun promo, atau menilai pengajuan kredit.'],
    ['Lihat perhitungannya', 'Buka langkah kerja AI untuk melihat data yang diperiksa dan alasan penyesuaian anggaran.'],
    ['Tinjau usulan', 'Untuk transaksi yang perlu persetujuan, periksa nominal dan sisa kas. Anda bisa mengubah, menyetujui, atau menolak usulan.'],
    ['Periksa hasil', 'Buka Pengadaan untuk melihat dokumen dan Riwayat aktivitas untuk memeriksa keputusan.'],
  ],
  'Menu': [
    ['Beranda', 'Lihat ringkasan usaha, jalankan tugas, dan tinjau usulan.'],
    ['Persediaan', 'Cek stok per produk dan simulasikan pesanan dari tiap kanal.'],
    ['Pengadaan', 'Buka dokumen pembelian, promo, dan pengajuan kredit.'],
    ['Arus kas', 'Tinjau proyeksi 14 hari serta dampak diskon terhadap margin.'],
    ['Riwayat aktivitas', 'Periksa langkah agen, keputusan, dan pengiriman data.'],
    ['Pengaturan', 'Tentukan batas kas, akses, dan transaksi otomatis.'],
  ],
  'Coba demo': [
    ['Periksa stok', 'Jalankan tugas Cek stok. Ubah jumlah pembelian, lalu setujui atau tolak usulan.'],
    ['Uji batas kas', 'Pilih Belanja hemat untuk melihat penyesuaian jumlah pesanan saat kebutuhan melebihi anggaran.'],
    ['Ganti peran', 'Klik profil di kanan atas untuk melihat akses manajer atau auditor.'],
    ['Mulai lagi', 'Pilih Atur ulang demo di menu untuk mengembalikan data contoh toko.'],
  ],
};

interface GuideProps {
  onClose: (dismiss: boolean) => void;
  onQuickStartMission: () => void;
  canRun: boolean;
}

export function OnboardingGuideModal({ onClose, onQuickStartMission, canRun }: GuideProps) {
  const [tab, setTab] = useState<keyof typeof guides>('Alur kerja');
  const [dismiss, setDismiss] = useState(true);

  return (
    <Dialog title="Panduan NiagaPilot" onClose={() => onClose(dismiss)} className="max-w-xl">
      <div className="panel-pad space-y-5">
        <div className="flex flex-wrap gap-1">
          {(Object.keys(guides) as Array<keyof typeof guides>).map((item) => (
            <button className="tab" key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>
          ))}
        </div>
        <ol className="space-y-4">
          {guides[tab].map(([title, detail]) => (
            <li key={title}>
              <h3>{title}</h3><p className="muted mt-1">{detail}</p>
            </li>
          ))}
        </ol>
        <label className="flex gap-2 items-center text-sm py-2 cursor-pointer">
          <input type="checkbox" checked={dismiss} onChange={(e) => setDismiss(e.target.checked)} className="size-5" />
          Sembunyikan pengingat panduan di beranda
        </label>
        <div className="flex flex-wrap gap-2 justify-end">
          <button className="btn" onClick={() => onClose(dismiss)}>Tutup panduan</button>
          {canRun && <button className="btn-primary" onClick={() => {
            onClose(dismiss);
            onQuickStartMission();
          }}>Jalankan cek stok</button>}
        </div>
      </div>
    </Dialog>
  );
}
