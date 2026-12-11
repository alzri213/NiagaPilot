# NiagaPilot — Agentic Operations, Procurement & Cashflow Copilot

> **Kompetisi Tech League 2026 — GDG on Campus IPB University**  
> **Cabang:** Software Development | **Tema:** *"Agentic Era: Human-AI Collaboration in the Digital Economy"*

**NiagaPilot** adalah aplikasi web kolaborasi Manusia–AI (*Human-AI Operational Command Center*) yang dirancang untuk satu segmen pelanggan utama di ekonomi digital Indonesia: **Pemilik / Manajer Operasional UMKM Ritel & F&B Kemasan Omnichannel** (skala mikro–menengah yang menjual produk di Shopee, Tokopedia, dan POS tanpa tim pengadaan maupun keuangan khusus).

Berbeda dari *chatbot* tanya-jawab biasa, NiagaPilot memecah instruksi bisnis tingkat tinggi menjadi sub-tugas terstruktur, mengeksekusi **Tool Calling** nyata (kueri database inventori & kas, kalkulator margin, pembuatan dokumen formal PO/Promo/Kredit, dan pengiriman HTTP Webhook), serta menahan setiap aksi kritis di **Human-in-the-Loop (HITL) Approval Gate** yang dilengkapi fitur **Approve**, **Edit/Revisi Parameter**, **Reject**, penegakan **RBAC**, dan **Audit Log**.

---

## Key Features

1. **Mission Command & Task Decomposition Console (`Command Center`)**
   - Menerima instruksi bahasa alami (*custom prompt*) maupun 4 skenario misi siap pakai, lalu memecahnya menjadi langkah kerja terstruktur (`pending` → `running` → `completed` / `waiting_approval` / `rejected`).
   - **Adaptive Re-planning:** Jika estimasi pengadaan melampaui batas aman kas (*Safety Cash Buffer*), agen otomatis menyusun ulang kuantitas PO dan menyarankan *clearance* stok *slow-moving*.
   - **Dual-Mode AI Engine:** Mendukung *Live Gemini / OpenAI Function Planning* ketika API key diisi, serta *Deterministic Demo Engine* yang tetap menjalankan tool nyata tanpa gagal bila offline atau tanpa API key.
2. **Human-in-the-Loop (HITL) Approval Gate & Interactive Payload Editor**
   - Menahan aksi berisiko tinggi (`CREATE_PURCHASE_ORDER`, `PUBLISH_MARKETPLACE_PROMO`, `AUTHORIZE_B2B_CREDIT`) sebelum mengubah database permanen atau mengirim webhook eksternal.
   - Pengguna dapat melakukan **Approve**, **Edit / Revisi** (mengubah qty PO, persentase diskon, kuota promo, atau limit kredit & DP dengan perhitungan ulang dampak kas langsung), atau **Reject** beserta alasan wajib.
3. **Omnichannel Inventory & Flash-Spike Simulator (`Inventori & Kanal`)**
   - Memantau *Days of Cover*, *burn rate*, dan sebaran kanal (Shopee, Tokopedia, POS), dilengkapi tombol **Simulasi Flash Spike** untuk menguji penurunan stok real-time dan memicu audit agen AI.
4. **Structured Documents & Ledger (`Pengadaan & Dokumen`)**
   - Menghasilkan dokumen resmi `PURCHASE_ORDER`, `PROMO_BRIEF`, dan `CREDIT_MEMO` yang berubah status dari `DRAFT` menjadi `FINALIZED` setelah lolos persetujuan manusia, lengkap dengan pratinjau cetak/PDF dan unduhan JSON.
5. **Cashflow Forecast & Sensitivity Analytics (`Analitik & Forecast`)**
   - Grafik SVG interaktif proyeksi kas 14 hari (*Baseline* vs *Setelah Komitmen Agen* + garis batas aman kas), grafik ketahanan stok SKU, dan kurva sensitivitas diskon terhadap *net margin*.
6. **Configurable HITL Policy, RBAC & Audit Webhook Inspector (`Kebijakan HITL` & `Audit & Webhook`)**
   - Pengaturan batas auto-approve, batas peran Owner (`403 Forbidden` jika *Manajer Ops* mencoba otorisasi di atas limit), serta inspeksi payload HTTP Webhook dan ekspor Audit Log ke **CSV / JSON**.

---

## Tech Stack

### Frontend (`/frontend`)
- **React** `^18.3.1` + **React DOM** `^18.3.1` (MIT)
- **Vite** `^6.0.6` + `@vitejs/plugin-react` `^4.3.4` (MIT)
- **TypeScript** `^5.7.2` (Apache-2.0)
- **Tailwind CSS** `^3.4.17` + PostCSS + Autoprefixer (MIT)
- **Lucide React** `^0.469.0` (ISC)

### Backend (`/backend`)
- **Node.js** `>= 20.0.0` (MIT)
- **Express** `^4.21.2` (MIT)
- **TypeScript** `^5.7.2` (Apache-2.0) + **tsx** `^4.19.2` (MIT)
- **Zod** `^3.24.1` (MIT)
- **CORS** `^2.8.5` (MIT) & **dotenv** `^16.4.7` (BSD-2-Clause)

---

## System Prerequisites

- **Node.js** versi `20.x` atau `22.x` (`node -v`)
- **npm** versi `10.x` atau lebih baru (`npm -v`)
- (Opsional) API key **Google Gemini** (`GEMINI_API_KEY`) atau **OpenAI-compatible** (`OPENAI_API_KEY`) untuk mode LLM live. Aplikasi tetap berjalan penuh 100% menggunakan *Deterministic Demo Engine* apabila API key tidak diisi.
- (Opsional untuk produksi Vercel multi-instance) Akun gratis **Upstash Redis REST** (`UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`).

---

## Environment Variables

### Backend (`backend/.env` — lihat `backend/.env.example`)
| Variabel | Default | Deskripsi |
| :--- | :--- | :--- |
| `PORT` | `4000` | Port HTTP server (dipakai lokal dan cPanel Node.js) |
| `NODE_ENV` | `development` | `development` atau `production` |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Daftar origin frontend dipisahkan koma (mendukung pola wildcard seperti `https://*.vercel.app`) |
| `STORAGE_DRIVER` | `auto` | `auto` \| `file` \| `memory` \| `upstash` |
| `DATA_FILE_PATH` | `./data/store.json` | Lokasi file JSON persisten (untuk lokal & cPanel) |
| `UPSTASH_REDIS_REST_URL` | *(kosong)* | URL REST Upstash Redis untuk persistensi stateless Vercel |
| `UPSTASH_REDIS_REST_TOKEN` | *(kosong)* | Token bearer Upstash Redis |
| `AI_PROVIDER` | `auto` | `auto` \| `gemini` \| `openai` \| `deterministic` |
| `GEMINI_API_KEY` | *(kosong)* | Opsional: API key Google Gemini |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Model Gemini untuk *structured mission planning* |
| `OPENAI_API_KEY` | *(kosong)* | Opsional: API key OpenAI atau provider kompatibel |
| `DEFAULT_EXTERNAL_WEBHOOK_URL` | *(kosong)* | Opsional: URL webhook eksternal (misal Discord / Webhook.site) |

### Frontend (`frontend/.env` — lihat `frontend/.env.example`)
| Variabel | Default | Deskripsi |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:4000` | Base URL backend API (tanpa garis miring di akhir) |
| `VITE_APP_NAME` | `NiagaPilot` | Override label nama aplikasi |

---

## Getting Started (Local Development)

Jalankan **Backend** dan **Frontend** pada dua terminal terpisah:

### 1. Menjalankan Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Backend berjalan di `http://localhost:4000` (cek kesehatan melalui `GET http://localhost:4000/api/health`).

### 2. Menjalankan Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173`.

### 3. Menjalankan Automated Tests (Backend)
```bash
cd backend
npm test
```

---

## Usage Example (Alur Demo End-to-End 90 Detik)

1. Buka aplikasi di browser — workspace langsung terbuka pada toko demo **Kopi & Kriya Nusantara** tanpa hambatan login.
2. Pada **Command Center**, pilih skenario **1. Audit Stok & PO Aman** lalu klik **Jalankan Agen**.
3. Amati panel kiri (*Task Decomposition & Tool Trace*): agen mengeksekusi `query_inventory_health`, `query_cashflow_and_payables`, `fetch_supplier_catalog`, dan `generate_po_or_promo_document` secara berurutan, lalu **berhenti** di langkah ke-5 (`waiting_approval`). Klik *Inspect Tool Payload* untuk melihat input/output JSON nyata.
4. Pada panel kanan (**Human-in-the-Loop Approval Gate**), klik **Edit / Revisi Parameter**, ubah kuantitas salah satu item PO, lalu perhatikan proyeksi sisa kas akhir yang ikut berubah otomatis.
5. Klik **Simpan Revisi & Approve**. Sistem langsung mencatat *diff* perubahan, memfinalisasi dokumen PO di tab **Pengadaan & Dokumen**, mengirim payload JSON ke `/api/webhooks/inbox` (terlihat di tab **Audit & Webhook**), serta memperbarui proyeksi kas di tab **Analitik & Forecast**.
6. Untuk menguji **RBAC** dan **Adaptive Re-planning**: ganti peran ke **Sinta Dewi (Manajer Operasional)** di pojok kanan atas, jalankan misi **4. Adaptive Budget Crunch**, lalu coba klik *Approve* pada transaksi bernilai besar — backend akan menolak dengan `403 Forbidden` dan mencatat peristiwa `RBAC_DENIED` di Audit Log.
7. Klik **Reset Data Dummy** di bar atas kapan saja untuk mengembalikan dataset ke kondisi awal.

---

## Demo Credentials & Role Switcher

Aplikasi dapat diakses **tanpa login wajib** (sesuai ketentuan evaluasi live & voting QR Code). Untuk menguji kontrol otorisasi **RBAC**, gunakan pengubah akun di bar atas atau menu **Akun Demo** berikut (100% data fiktif):

| Nama | Email Demo | Passcode Demo | Peran (`role`) | Hak Akses |
| :--- | :--- | :--- | :--- | :--- |
| **Raka Pratama** | `raka.owner@kopikriya.demo` | `DEMO-OWNER-2026` | `owner_approver` | Akses penuh: jalankan agen, ubah kebijakan HITL, approve/reject seluruh nominal |
| **Sinta Dewi** | `sinta.ops@kopikriya.demo` | `DEMO-OPS-2026` | `ops_manager` | Jalankan agen & approve transaksi ≤ batas kebijakan; nominal besar wajib eskalasi Owner |
| **Bima Putra** | `bima.audit@kopikriya.demo` | `DEMO-AUDIT-2026` | `auditor_viewer` | Mode baca saja (*read-only*): pantau log, dokumen, webhook, dan ekspor audit CSV/JSON |

---

## Separate Deployment Guide (cPanel & Vercel)

Arsitektur NiagaPilot memisahkan `/frontend` dan `/backend` secara penuh sehingga keduanya bebas di-deploy dalam kombinasi apa pun (cPanel + cPanel, Vercel + Vercel, atau Frontend di cPanel + Backend di Vercel dan sebaliknya).

### A. Deploy Frontend ke cPanel (Static Apache Hosting)
1. Masuk ke `frontend/` dan buat file `.env.production`:
   ```env
   VITE_API_BASE_URL=https://api-anda.domainanda.com
   ```
2. Build aset statis:
   ```bash
   npm install
   npm run build
   ```
3. Unggah seluruh isi folder `frontend/dist/` (pastikan file tersembunyi `.htaccess` ikut terunggah dari `public/.htaccess`) ke folder `public_html/` atau subdomain frontend di cPanel File Manager.

### B. Deploy Frontend ke Vercel
1. Hubungkan repositori ke Vercel dan atur **Root Directory** ke `frontend`.
2. Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.
3. Tambahkan Environment Variable di Vercel Project Settings:
   - `VITE_API_BASE_URL` = URL backend Anda (mis. `https://niagapilot-api.vercel.app`).
4. `frontend/vercel.json` otomatis menangani *SPA rewrites* ke `/index.html`.

### C. Deploy Backend ke cPanel (Node.js Selector / Phusion Passenger)
1. Di komputer lokal atau terminal SSH cPanel, masuk ke `backend/`, install dependency dan compile TypeScript:
   ```bash
   npm install
   npm run build
   ```
2. Unggah folder `backend/` (termasuk `dist/`, `package.json`, `app.cjs`) ke direktori aplikasi Node.js di cPanel.
3. Pada menu **Setup Node.js App** di cPanel:
   - **Node.js Version:** 20.x atau 22.x
   - **Application Mode:** Production
   - **Application Startup File:** `app.cjs` (file wrapper CommonJS yang memanggil `./dist/server.js`)
   - Tambahkan Environment Variables pada panel cPanel:
     - `NODE_ENV=production`
     - `STORAGE_DRIVER=file`
     - `CORS_ORIGINS=https://frontend-anda.com,https://www.frontend-anda.com`
4. Klik **Run NPM Install** (bila `node_modules` tidak ikut diunggah) lalu **Restart**. Uji endpoint `https://api-anda.domainanda.com/api/health`.

### D. Deploy Backend ke Vercel (Serverless Functions)
1. Buat proyek Vercel terpisah dari repositori yang sama dan atur **Root Directory** ke `backend`.
2. `backend/vercel.json` dan `backend/api/index.ts` otomatis mengekspos `createApp()` sebagai serverless endpoint.
3. Tambahkan Environment Variables di Vercel:
   - `NODE_ENV=production`
   - `CORS_ORIGINS=https://frontend-anda.vercel.app,https://domain-cpanel-anda.com`
   - *(Direkomendasikan agar state persisten antar cold start serverless)* Isi `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` dengan `STORAGE_DRIVER=auto`. Jika dibiarkan kosong, sistem otomatis menggunakan fallback `/tmp` agar smoke test tetap berjalan lancar.
   - *(Opsional)* `GEMINI_API_KEY` untuk mengaktifkan *Live Gemini Tool-Calling*.

---

## License & Acknowledgments

- **Lisensi:** Proyek ini dirilis di bawah lisensi **MIT License**.
- **Pernyataan Data Sintetis:** Seluruh nama toko (*Kopi & Kriya Nusantara*), produk, supplier, reseller, nomor faktur, serta akun demo di dalam repositori ini adalah data sintetis fiktif dan tidak mengandung data pribadi nyata.
- **Pustaka Pihak Ketiga:** Express, React, Vite, Tailwind CSS, Zod, Lucide Icons, dan TypeScript digunakan sesuai lisensi open-source masing-masing (MIT / ISC / Apache-2.0 / BSD-2-Clause).
- **Ucapan Terima Kasih:** Disusun untuk kompetisi **Tech League 2026** oleh **Google Developer Group on Campus (GDGoC) IPB University**.
