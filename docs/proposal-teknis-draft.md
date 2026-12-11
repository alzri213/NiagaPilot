# Draf Kerangka Proposal Teknis — Tech League 2026 (GDGoC IPB University)

> **Catatan Format Resmi (Guidebook hal. 16):**
> - **Font:** Times New Roman, judul ukuran 14 pt, isi ukuran 12 pt.
> - **Spasi & Perataan:** 1,5 spasi, rata kiri–kanan (*justified*). Istilah teknis berbahasa asing ditulis *italic*.
> - **Margin & Kertas:** A4 portrait; Kiri 4 cm, Atas 3 cm, Kanan 3 cm, Bawah 3 cm.
> - **Batas Halaman:** Maksimal 10 halaman isi (tidak termasuk Cover, Daftar Pustaka maks. 1 halaman, dan Lampiran maks. 5 halaman).
> - **Penamaan File PDF:** `SoftDev_Nama Tim_Nama Ketua Tim_Proposal.pdf` (maks. 10 MB).

---

## A. Sampul (Cover)
*(Gunakan template resmi panitia dari `ipb.link/cover-proposal-tech-league` dengan identitas tim, nama ketua, asal sekolah/perguruan tinggi, dan judul karya: **NiagaPilot: Platform Kolaborasi Manusia–AI untuk Orkestrasi Pengadaan, Inventori, dan Arus Kas UMKM Omnichannel**).*

---

## B. Latar Belakang Masalah
1. **Masalah Nyata di Sektor Ekonomi Digital:**
   Pertumbuhan perdagangan digital (*e-commerce* dan *social commerce*) mendorong pelaku UMKM berjualan secara *omnichannel* (Shopee, Tokopedia, dan kasir toko/POS secara bersamaan). Namun pada praktiknya, mayoritas UMKM skala mikro–kecil menengah masih mengelola keputusan pengadaan stok (*restock*), penentuan harga promo, dan kredit *reseller* secara manual berbasis intuisi dan lembar sebar terpisah. Hal ini memicu dua kerugian langsung:
   - *Stockout* pada SKU terlaris saat terjadi lonjakan pesanan mendadak di salah satu kanal penjualan.
   - *Overbuying* atau pembelian stok berlebih tanpa memperhatikan kewajiban utang *supplier* yang segera jatuh tempo, sehingga mengganggu likuiditas kas operasional (*cash crunch*).
   *(Catatan tim: sisipkan 1–2 sitasi data resmi nasional terkini terkait kontribusi/digitalisasi UMKM Indonesia dari KemenkopUKM, BPS, atau laporan e-Conomy SEA dan cantumkan pada Daftar Pustaka IEEE).*
2. **Target Satu Pelanggan Utama:**
   **Pemilik atau Manajer Operasional UMKM Ritel & F&B Kemasan Omnichannel** (omzet Rp 30 juta–Rp 300 juta/bulan, mengelola 15–150 SKU pada 2+ kanal penjualan digital tanpa departemen *procurement* atau *finance* khusus).
3. **Batasan Ruang Lingkup Masalah:**
   Sistem berfokus pada orkestrasi keputusan operasional internal UMKM (audit stok, batas aman kas, penyusunan *Purchase Order*, simulasi margin promo *slow-moving*, dan evaluasi risiko kredit B2B *reseller*) dengan integrasi kanal dan *supplier* disimulasikan melalui REST API serta *webhook gateway* menggunakan data sintetis yang aman tanpa data pribadi nyata.

---

## C. Solusi yang Ditawarkan
1. **Bentuk Produk:**
   Aplikasi web interaktif (*browser-based SaaS Command Center*) **NiagaPilot** dengan arsitektur *frontend* dan *backend* terpisah yang dapat di-deploy mandiri di cPanel maupun Vercel.
2. **Fitur Utama Produk:**
   - **Mission Command & Task Decomposition Console:** Memecah instruksi bisnis tingkat tinggi menjadi langkah kerja terstruktur beserta inspeksi payload *tool calling* secara transparan, serta kemampuan *adaptive re-planning* saat anggaran kas terbatas.
   - **Human-in-the-Loop (HITL) Approval Gate & Payload Editor:** Gerbang persetujuan wajib sebelum eksekusi aksi kritis dengan opsi *Approve*, *Edit/Revisi* parameter langsung, dan *Reject* disertai alasan tertulis.
   - **Omnichannel Inventory & Flash-Spike Simulator:** Pemantauan *days of cover* antar kanal serta simulator lonjakan pesanan marketplace real-time.
   - **Structured Document Generator & Cashflow Analytics:** Pembuatan dokumen formal PO, Promo Brief, dan Memo Kredit siap cetak/ekspor JSON serta grafik proyeksi arus kas 14 hari.
   - **Configurable HITL Policy, RBAC & Audit Webhook Inspector:** Pengaturan ambang batas otonomi AI, penegakan kontrol akses berbasis peran (*RBAC*), rekam jejak *diff* perubahan manusia, dan inspeksi pengiriman *webhook* HTTP.
3. **Keunggulan Dibanding Solusi Eksisting:**
   - Dibanding **ERP konvensional**: jauh lebih ringkas dan proaktif karena agen AI melakukan pemindaian lintas modul dan menyusun rekomendasi kuantitatif siap eksekusi dalam satu klik.
   - Dibanding **Chatbot AI generik**: tidak berhenti pada saran teks; NiagaPilot memicu eksekusi sistem nyata (*database query*, kalkulasi *EOQ/margin*, penulisan dokumen, dan *webhook dispatch*) dengan kendali keamanan finansial di tangan manusia.
4. **Pembagian Peran Agen AI dan Kendali Manusia (*Human-in-the-Loop*):**
   - **Ranah Agen AI (Otonom):** Pemecahan tugas (*task decomposition*), kueri inventori & arus kas, penarikan penawaran katalog *supplier*, simulasi margin diskon, *re-planning* kuantitas saat *budget crunch*, dan penyusunan draf dokumen.
   - **Ranah Manusia (Validator Akhir):** Menentukan aturan batas otonomi (*policy guardrail*), meninjau proyeksi kas sebelum komitmen belanja, merevisi kuantitas/diskon sesuai konteks lapangan (misal jadwal libur toko atau negosiasi informal), dan memberikan otorisasi final (*Approve / Reject*) berdasarkan peran (*RBAC*).

---

## D. Rancangan Teknis
1. **Diagram Arsitektur Sistem:**
   Sertakan diagram hubungan *Frontend* (React + Vite SPA), *Backend Core* (`createApp()` Express REST API), *Agent Orchestrator & Dual-Mode Planner*, *Repository Adapter* (File JSON cPanel / Upstash Redis Vercel), serta *Webhook Dispatcher*.
2. **Alur Kerja Pengguna dan Interaksi Agen (*User & Agent Workflow*):**
   Jelaskan siklus 5 tahap: (1) Input misi oleh pengguna, (2) *Task decomposition* & eksekusi *safe tools*, (3) Evaluasi *Policy Guardrail*, (4) Penahanan pada *HITL Checkpoint* (`awaiting_approval`), dan (5) Keputusan manusia (*Approve / Edit / Reject*) yang memicu mutasi state persisten, pengiriman *webhook*, serta pencatatan *audit log*.
3. **Spesifikasi Integrasi AI & Daftar Alat (*Tool Calling*):**
   - **Model & Strategi Integrasi:** *Dual-Mode Orchestration* — menggunakan Google Gemini (`gemini-2.5-flash` via REST `generateContent`) atau OpenAI-compatible API untuk perencanaan berbasis konteks saat API key tersedia, serta *Deterministic Rule-Based Planner* sebagai *fail-safe fallback* demi stabilitas demonstrasi.
   - **Daftar 7 Tool Internal/Eksternal yang Dipanggil Agen:**
     1. `query_inventory_health` — kueri status stok, *burn rate*, dan deteksi SKU kritis/`SLOW_MOVING`.
     2. `query_cashflow_and_payables` — kueri kas operasional, utang jatuh tempo, dan proyeksi 14 hari.
     3. `fetch_supplier_catalog` — pemanggilan data harga grosir *supplier*, *MOQ*, dan deteksi batasan anggaran.
     4. `simulate_promo_margin` — kalkulasi sensitivitas *net margin* dan potensi likuidasi stok.
     5. `evaluate_reseller_credit` — skoring risiko kredit B2B *reseller* dan rekomendasi *DP*.
     6. `generate_po_or_promo_document` — penulisan dokumen terstruktur (`DRAFT` → `FINALIZED`).
     7. `dispatch_critical_action` — mutasi state akhir + pemicu HTTP POST *webhook* (ke `/api/webhooks/inbox` maupun URL eksternal) yang hanya dieksekusi setelah lolos gerbang HITL.
4. **Tech Stack beserta Versi dan Lisensi Utama:**
   - **Frontend:** React `18.3.1` (MIT), Vite `6.0.6` (MIT), TypeScript `5.7.2` (Apache-2.0), Tailwind CSS `3.4.17` (MIT), Lucide React `0.469.0` (ISC).
   - **Backend:** Node.js `>=20.0.0` (MIT), Express `4.21.2` (MIT), TypeScript `5.7.2` (Apache-2.0), Zod `3.24.1` (MIT), CORS `2.8.5` (MIT), dotenv `16.4.7` (BSD-2-Clause), tsx `4.19.2` (MIT).

---

## E. Rencana Pengerjaan
*(Sesuaikan nama anggota & pembagian tugas riil tim Anda selama periode **7 Desember 2026 – 6 Januari 2027**).*
- **Anggota 1 (Backend & Agentic Engineer):** Perancangan *state repository* (cPanel/Vercel), *tool calling engine*, *HITL policy guard*, serta pengujian API otomatis.
- **Anggota 2 (Frontend & UI/UX Engineer):** Implementasi 6 modul *Command Center* React + Tailwind, grafik proyeksi kas SVG, dan editor *checkpoint* HITL.
- **Anggota 3 (AI Integration, DevOps & QA):** Konfigurasi integrasi Gemini API, deployment terpisah cPanel/Vercel, penyiapan dataset sintetis aman, video demo *one-take*, dan penyusunan poster/proposal.

---

## F. Dampak dan Keberlanjutan
1. **Tolok Ukur Keberhasilan:**
   - Waktu penyusunan keputusan *restock* dan kalkulasi dampak kas berkurang dari proses manual multi-spreadsheet menjadi di bawah 1 menit per siklus misi dengan 0% pelanggaran batas *safety cash buffer* akibat *guardrail* otomatis.
   - 100% transaksi bernilai di atas ambang kebijakan tercatat dalam *audit log* beserta *before–after diff* revisi manusia.
2. **Potensi Implementasi Nyata & Peta Jalan (*Roadmap*) Pasca-Kompetisi:**
   - **Fase 1 (Jangka Pendek):** Integrasi *OAuth* langsung ke API resmi *marketplace* Indonesia (Tokopedia/Shopee Open Platform) dan WhatsApp Business Cloud API untuk konfirmasi *supplier* otomatis.
   - **Fase 2 (Jangka Menengah):** Penambahan modul *multi-outlet inventory transfer*, database PostgreSQL multi-tenant terenkripsi, dan model *time-series demand forecasting* musiman (Ramadan/Harbolnas).

---

## G. Kesimpulan dan Saran
- **Kesimpulan:** NiagaPilot membuktikan implementasi nyata kolaborasi Manusia–AI pada ekonomi digital yang melampaui respons teks biasa melalui *task decomposition*, *tool calling* lintas inventori–kas–webhook, serta gerbang kendali manusia (*Approve / Edit / Reject*) dengan fleksibilitas *deployment* di cPanel maupun Vercel.
- **Batasan Teknis & Saran Pengembangan:** Saat ini konektor kanal *marketplace* masih berjalan sebagai simulator REST/webhook berbasis data sintetis dan *file/Upstash storage* dirancang untuk demonstrasi skala UMKM tunggal. Pengembangan selanjutnya disarankan menambahkan otentikasi JWT multi-tenant penuh, enkripsi kredensial API *marketplace*, serta *message queue* untuk pemrosesan lonjakan pesanan skala besar.

---

## H. Daftar Pustaka (Gaya IEEE — Maksimal 1 Halaman)
*(Gunakan format penomoran `[1]`, `[2]` sesuai gaya IEEE; pastikan setiap referensi berasal dari sumber primer yang diverifikasi langsung oleh tim).*
- Contoh referensi framework/teknis yang digunakan:
  - `[1]` S. Yao et al., "ReAct: Synergizing Reasoning and Acting in Language Models," *ICLR*, 2023.
  - `[2]` Google, "Gemini API Function Calling Documentation," Google AI for Developers. [Online]. Tersedia: https://ai.google.dev/gemini-api/docs/function-calling
  - `[3]` Express.js, "Express 4.x API Reference," OpenJS Foundation. [Online]. Tersedia: https://expressjs.com/
  - `[4]` *(Tambahkan sumber resmi BPS / KemenkopUKM tentang UMKM Digital Indonesia yang dirujuk pada Bagian B).*

---

## I. Lampiran (Maksimal 5 Halaman)
- **Tangkapan Layar Utama (3–6 gambar + keterangan 1 baris per gambar):**
  1. Tampilan *Command Center*: *Task Decomposition* & inspeksi payload *Tool Call*.
  2. Panel *Human-in-the-Loop Approval Gate* dalam mode *Edit / Revisi Parameter*.
  3. Tab *Inventori & Simulator Lonjakan Order Marketplace*.
  4. Pratinjau dokumen formal *Purchase Order* & *Analitik Proyeksi Arus Kas 14 Hari*.
  5. Tab *Kebijakan HITL & Matriks RBAC* serta *Audit Log & Webhook Inspector*.
- **Diagram Teknis Pendukung:** Diagram Arsitektur Sistem & Alur *Sequence* HITL.
- **Potongan Kode Inti (Maks. 10 baris per blok, Courier New 10 pt):** Cuplikan `createApp()` dan *Policy Guardrail HITL* pada `orchestrator.ts`.
