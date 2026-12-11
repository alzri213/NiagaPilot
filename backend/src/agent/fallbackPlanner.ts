import type { WorkspaceState } from '../types/domain.js';
import type { PlannedMissionBlueprint } from './llmPlanner.js';

function extractRupiahCap(prompt: string): number | undefined {
  const jutaMatch = prompt.match(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)/i);
  if (jutaMatch) {
    const val = Number(jutaMatch[1].replace(',', '.'));
    if (!Number.isNaN(val)) return Math.round(val * 1_000_000);
  }
  const rpMatch = prompt.match(/(?:rp\.?\s*)(\d[\d.]{4,})/i);
  if (rpMatch) {
    const num = Number(rpMatch[1].replace(/\./g, ''));
    if (!Number.isNaN(num)) return num;
  }
  return undefined;
}

function extractPercent(prompt: string): number | undefined {
  const pctMatch = prompt.match(/(\d{1,2})\s*%/);
  if (pctMatch) {
    const val = Number(pctMatch[1]);
    if (!Number.isNaN(val) && val >= 5 && val <= 45) return val;
  }
  return undefined;
}

export function generateDeterministicPlan(
  prompt: string,
  state: WorkspaceState,
  presetId?: string
): PlannedMissionBlueprint {
  const lower = prompt.toLowerCase();

  // Check preset or keywords
  const isCredit =
    presetId === 'credit' ||
    lower.includes('kredit') ||
    lower.includes('tempo') ||
    lower.includes('reseller') ||
    lower.includes('berkah') ||
    lower.includes('kedai sore');

  if (isCredit) {
    const resellerHint = lower.includes('kedai sore')
      ? 'Kedai Sore'
      : lower.includes('berkah')
        ? 'Berkah Jaya'
        : undefined;

    return {
      missionType: 'B2B_CREDIT_REVIEW',
      missionTitle: 'Audit Kelayakan Kredit & Piutang Reseller B2B',
      reasoningSummary:
        'Instruksi dipecah menjadi pengecekan posisi kas, evaluasi skor risiko pembayaran reseller B2B, penyusunan memo kredit, dan penahanan gerbang persetujuan manusia sebelum piutang disetujui.',
      targetSkus: [],
      promptHint: resellerHint,
      stepTitles: {
        step1: 'Audit Posisi Kas & Piutang Berjalan',
        step2: 'Evaluasi Skor Risiko & Histori Bayar Reseller',
        step3: 'Susun Draf Memo Otorisasi Kredit B2B',
        step4: 'Validasi Kebijakan Limit & Persyaratan DP',
        step5: 'Gerbang HITL: Otorisasi Kredit & Kirim Webhook',
      },
    };
  }

  const isPromo =
    presetId === 'promo' ||
    lower.includes('promo') ||
    lower.includes('diskon') ||
    lower.includes('flash') ||
    lower.includes('slow') ||
    lower.includes('mati') ||
    lower.includes('keripik') ||
    lower.includes('hampers');

  if (isPromo) {
    const matchedSkus = state.inventory
      .filter(
        (s) =>
          lower.includes(s.sku.toLowerCase()) ||
          s.name
            .toLowerCase()
            .split(' ')
            .some((word) => word.length > 4 && lower.includes(word))
      )
      .map((s) => s.sku);

    const discountPct = extractPercent(prompt) ?? 20;
    return {
      missionType: 'CLEARANCE_PROMO',
      missionTitle: `Optimasi Clearance & Promo Margin (${discountPct}%)`,
      reasoningSummary:
        'Agen mengidentifikasi SKU slow-moving dari database inventori, mensimulasikan sensitivitas net margin pasca-diskon, menyusun brief kampanye, lalu menahan publikasi marketplace di Checkpoint HITL.',
      targetSkus: matchedSkus,
      discountPct,
      quotaUnits: 45,
      stepTitles: {
        step1: 'Pindai SKU Slow-Moving & Umur Stok Gudang',
        step2: 'Simulasi Net Margin & Kecepatan Perputaran Diskon',
        step3: 'Evaluasi Dampak Arus Kas Masuk Proyeksi',
        step4: 'Buat Draf Brief Kampanye Omnichannel',
        step5: 'Gerbang HITL: Publikasi Promo ke Marketplace',
      },
    };
  }

  const isBudgetCrunch =
    presetId === 'crunch' ||
    lower.includes('besar') ||
    lower.includes('lonjakan') ||
    lower.includes('semua sku') ||
    lower.includes('agresif') ||
    lower.includes('penuh 30 hari');

  const budgetCapIdr = extractRupiahCap(prompt);
  const matchedSkus = state.inventory
    .filter(
      (s) =>
        lower.includes(s.sku.toLowerCase()) ||
        (lower.includes('gayo') && s.sku.includes('GAYO')) ||
        (lower.includes('pouch') && s.sku.includes('POUCH')) ||
        (lower.includes('robusta') && s.sku.includes('ROBUSTA')) ||
        (lower.includes('bali') && s.sku.includes('BALI'))
    )
    .map((s) => s.sku);

  if (isBudgetCrunch) {
    return {
      missionType: 'BUDGET_CRUNCH_RESTOCK',
      missionTitle: 'Restock Agresif dengan Adaptive Cashflow Guard',
      reasoningSummary:
        'Agen menghitung kebutuhan restock skala besar, memeriksa batas aman likuiditas kas, melakukan adaptive re-planning bila anggaran terlampaui, lalu meminta otorisasi manusia.',
      targetSkus: matchedSkus.length > 0 ? matchedSkus : ['KOPI-GAYO-250', 'ROBUSTA-LPG-250', 'KOPI-BALI-500'],
      budgetCapIdr,
      requestedQtyMultiplier: 3.2,
      stepTitles: {
        step1: 'Audit Stok Kritis & Proyeksi Permintaan Tinggi',
        step2: 'Cek Saldo Kas & Kewajiban Jatuh Tempo',
        step3: 'Kueri Penawaran Grosir & Deteksi Batas Anggaran',
        step4: 'Susun Dokumen Purchase Order Adaptif',
        step5: 'Gerbang HITL: Otorisasi PO & Pengiriman Webhook',
      },
    };
  }

  return {
    missionType: 'RESTOCK_PROCUREMENT',
    missionTitle: 'Audit Stok Kritis & Pengadaan Restock Aman',
    reasoningSummary:
      'Agen memecah instruksi menjadi audit stok berisiko habis, verifikasi batas aman arus kas, perbandingan harga katalog supplier, pembuatan draf PO, dan gerbang persetujuan manusia.',
    targetSkus: matchedSkus,
    budgetCapIdr,
    requestedQtyMultiplier: 1,
    stepTitles: {
      step1: 'Audit Kesehatan Inventori & Burn Rate Harian',
      step2: 'Analisis Kas Operasional & Utang Jatuh Tempo',
      step3: 'Ambil Penawaran Harga Supplier & Hitung Qty Optimal',
      step4: 'Buat Dokumen Draf Purchase Order Terstruktur',
      step5: 'Gerbang HITL: Terbitkan PO & Webhook Supplier',
    },
  };
}
