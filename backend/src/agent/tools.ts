import { randomUUID } from 'node:crypto';
import { computeSkuDerivedFields } from '../data/seedData.js';
import type {
  B2BCreditRequest,
  CheckpointPayload,
  CreditActionPayload,
  DemoRole,
  GeneratedDocument,
  PromoActionPayload,
  PromoCampaignLine,
  PurchaseOrderActionPayload,
  PurchaseOrderLine,
  SkuItem,
  WebhookDelivery,
  WorkspaceState,
} from '../types/domain.js';

export interface CashflowSnapshot {
  operatingCashIdr: number;
  reservedCashIdr: number;
  availableCashIdr: number;
  pendingPayablesIdr: number;
  pendingReceivablesIdr: number;
  minCashBufferIdr: number;
  safeProcurementBudgetIdr: number;
  forecast14Days: Array<{
    day: number;
    label: string;
    baselineCashIdr: number;
    projectedCashIdr: number;
    safetyFloorIdr: number;
  }>;
}

export function buildCashflowSnapshot(
  state: WorkspaceState,
  pendingCommitmentDeltaIdr = 0
): CashflowSnapshot {
  const { operatingCashIdr, reservedCashIdr, pendingPayablesIdr, pendingReceivablesIdr, payablesSchedule } =
    state.cashflow;
  const availableCashIdr = operatingCashIdr - reservedCashIdr;
  const minCashBufferIdr = state.policy.minCashBufferIdr;
  const safeProcurementBudgetIdr = Math.max(
    0,
    availableCashIdr - pendingPayablesIdr - minCashBufferIdr
  );

  // Estimate average daily revenue and COGS outflow from current SKU velocities
  const estDailyGrossInflow = state.inventory.reduce(
    (sum, sku) => sum + sku.dailyVelocity * sku.sellingPriceIdr * 0.45,
    0
  );

  const forecast14Days: CashflowSnapshot['forecast14Days'] = [];
  let runningBaseline = availableCashIdr;
  let runningProjected = availableCashIdr - pendingCommitmentDeltaIdr;

  for (let day = 1; day <= 14; day += 1) {
    const dueToday = payablesSchedule
      .filter((p) => p.status !== 'PAID' && p.dueInDays === day)
      .reduce((sum, p) => sum + p.amountIdr, 0);

    const arInflow = day === 5 ? Math.round(pendingReceivablesIdr * 0.5) : day === 11 ? Math.round(pendingReceivablesIdr * 0.5) : 0;
    const dailyNet = Math.round(estDailyGrossInflow * 0.38) + arInflow - dueToday;

    runningBaseline += dailyNet;
    runningProjected += dailyNet;

    forecast14Days.push({
      day,
      label: `H+${day}`,
      baselineCashIdr: Math.max(0, Math.round(runningBaseline)),
      projectedCashIdr: Math.round(runningProjected),
      safetyFloorIdr: minCashBufferIdr,
    });
  }

  return {
    operatingCashIdr,
    reservedCashIdr,
    availableCashIdr,
    pendingPayablesIdr,
    pendingReceivablesIdr,
    minCashBufferIdr,
    safeProcurementBudgetIdr,
    forecast14Days,
  };
}

export function toolQueryInventoryHealth(
  state: WorkspaceState,
  args: { focusSkus?: string[] }
): {
  summary: string;
  criticalSkus: SkuItem[];
  lowSkus: SkuItem[];
  slowMovingSkus: SkuItem[];
  totalInventoryCostIdr: number;
} {
  state.inventory = state.inventory.map(computeSkuDerivedFields);
  const pool =
    args.focusSkus && args.focusSkus.length > 0
      ? state.inventory.filter((s) => args.focusSkus!.includes(s.sku))
      : state.inventory;

  const criticalSkus = pool.filter((s) => s.healthStatus === 'CRITICAL');
  const lowSkus = pool.filter((s) => s.healthStatus === 'LOW');
  const slowMovingSkus = pool.filter((s) => s.healthStatus === 'SLOW_MOVING');
  const totalInventoryCostIdr = state.inventory.reduce(
    (sum, s) => sum + s.stock * s.unitCostIdr,
    0
  );

  return {
    summary: `Terdeteksi ${criticalSkus.length} SKU kritis (<3 hari habis), ${lowSkus.length} SKU menipis, dan ${slowMovingSkus.length} SKU slow-moving.`,
    criticalSkus,
    lowSkus,
    slowMovingSkus,
    totalInventoryCostIdr,
  };
}

export function toolQueryCashflowAndPayables(state: WorkspaceState): {
  summary: string;
  snapshot: CashflowSnapshot;
} {
  const snapshot = buildCashflowSnapshot(state);
  return {
    summary: `Kas tersedia Rp ${snapshot.availableCashIdr.toLocaleString('id-ID')}, tagihan jatuh tempo Rp ${snapshot.pendingPayablesIdr.toLocaleString('id-ID')}, anggaran belanja aman maks Rp ${snapshot.safeProcurementBudgetIdr.toLocaleString('id-ID')}.`,
    snapshot,
  };
}

export function toolFetchSupplierCatalog(
  state: WorkspaceState,
  args: {
    targetSkus: string[];
    budgetCapIdr?: number;
    requestedQtyMultiplier?: number;
  }
): {
  summary: string;
  supplierId: string;
  supplierName: string;
  items: PurchaseOrderLine[];
  totalIdr: number;
  budgetConstrained: boolean;
  constraintReason?: string;
} {
  const cashSnapshot = buildCashflowSnapshot(state);
  const effectiveCap =
    args.budgetCapIdr && args.budgetCapIdr > 0
      ? Math.min(args.budgetCapIdr, cashSnapshot.safeProcurementBudgetIdr)
      : cashSnapshot.safeProcurementBudgetIdr;

  const candidateItems = state.inventory.filter((sku) =>
    args.targetSkus.length > 0
      ? args.targetSkus.includes(sku.sku)
      : sku.healthStatus === 'CRITICAL' || sku.healthStatus === 'LOW'
  );

  const selectedSkus = candidateItems.length > 0 ? candidateItems : state.inventory.slice(0, 2);

  // Pick primary supplier matching highest priority critical SKU
  const primarySupplierId = selectedSkus[0]?.supplierId || 'SUP-01';
  const supplier =
    state.suppliers.find((sup) => sup.id === primarySupplierId) || state.suppliers[0];

  const multiplier = args.requestedQtyMultiplier && args.requestedQtyMultiplier > 0 ? args.requestedQtyMultiplier : 1;

  // Build initial desired lines for items belonging to primary supplier (or fall back to all requested SKUs via their respective quotes)
  const matchingCatalogSkus = selectedSkus.filter((s) =>
    supplier.catalog.some((c) => c.sku === s.sku)
  );
  const finalSkuPool = matchingCatalogSkus.length > 0 ? matchingCatalogSkus : selectedSkus;

  let lines: PurchaseOrderLine[] = finalSkuPool.map((skuItem) => {
    const supMatch =
      state.suppliers
        .flatMap((sup) => sup.catalog.map((cat) => ({ sup, cat })))
        .find((entry) => entry.cat.sku === skuItem.sku) || null;
    const unitPrice = supMatch ? supMatch.cat.wholesalePriceIdr : skuItem.unitCostIdr;
    const moq = supMatch ? supMatch.cat.moq : 10;
    const targetDaysCover = 10;
    const rawNeeded = Math.max(
      moq,
      Math.ceil((skuItem.dailyVelocity * targetDaysCover - skuItem.stock) * multiplier)
    );
    const qty = Math.max(moq, Math.round(rawNeeded / 5) * 5);
    return {
      sku: skuItem.sku,
      name: skuItem.name,
      qty,
      unitPriceIdr: unitPrice,
      subtotalIdr: qty * unitPrice,
    };
  });

  let totalIdr = lines.reduce((sum, l) => sum + l.subtotalIdr, 0);
  let budgetConstrained = false;
  let constraintReason: string | undefined;

  if (totalIdr > effectiveCap && effectiveCap > 0) {
    budgetConstrained = true;
    constraintReason = `Total kebutuhan awal Rp ${totalIdr.toLocaleString('id-ID')} melampaui batas aman kas Rp ${effectiveCap.toLocaleString('id-ID')}. Agen menyesuaikan kuantitas secara proporsional agar cash buffer terjaga.`;

    const ratio = Math.max(0.25, (effectiveCap * 0.92) / totalIdr);
    lines = lines.map((line) => {
      const catItem = supplier.catalog.find((c) => c.sku === line.sku);
      const minUnit = catItem ? Math.min(catItem.moq, line.qty) : 5;
      const adjustedQty = Math.max(minUnit, Math.floor((line.qty * ratio) / 5) * 5 || minUnit);
      return {
        ...line,
        qty: adjustedQty,
        subtotalIdr: adjustedQty * line.unitPriceIdr,
      };
    });
    totalIdr = lines.reduce((sum, l) => sum + l.subtotalIdr, 0);
  }

  return {
    summary: `Katalog ${supplier.name}: ${lines.length} SKU senilai Rp ${totalIdr.toLocaleString('id-ID')} (lead time ${supplier.leadTimeDays} hari).`,
    supplierId: supplier.id,
    supplierName: supplier.name,
    items: lines,
    totalIdr,
    budgetConstrained,
    constraintReason,
  };
}

export function toolSimulatePromoMargin(
  state: WorkspaceState,
  args: { discountPct?: number; targetSkus?: string[]; quotaUnits?: number }
): {
  summary: string;
  discountPct: number;
  quotaUnits: number;
  items: PromoCampaignLine[];
  avgNetMarginPct: number;
  projectedCashUnlockIdr: number;
} {
  const discountPct = Math.min(45, Math.max(5, args.discountPct ?? 18));
  const quotaUnits = Math.min(100, Math.max(10, args.quotaUnits ?? 40));

  const pool =
    args.targetSkus && args.targetSkus.length > 0
      ? state.inventory.filter((s) => args.targetSkus!.includes(s.sku))
      : state.inventory.filter((s) => s.healthStatus === 'SLOW_MOVING');
  const selected = pool.length > 0 ? pool : state.inventory.slice(-2);

  const items: PromoCampaignLine[] = selected.map((sku) => {
    const promoPriceIdr = Math.round((sku.sellingPriceIdr * (100 - discountPct)) / 100 / 500) * 500;
    const netMarginPct = Number(
      (((promoPriceIdr - sku.unitCostIdr) / promoPriceIdr) * 100).toFixed(1)
    );
    return {
      sku: sku.sku,
      name: sku.name,
      originalPriceIdr: sku.sellingPriceIdr,
      discountPct,
      promoPriceIdr,
      unitCostIdr: sku.unitCostIdr,
      netMarginPct,
    };
  });

  const avgNetMarginPct = Number(
    (items.reduce((sum, i) => sum + i.netMarginPct, 0) / Math.max(1, items.length)).toFixed(1)
  );
  const projectedCashUnlockIdr = items.reduce(
    (sum, item) => sum + item.promoPriceIdr * Math.round(quotaUnits / items.length),
    0
  );

  return {
    summary: `Simulasi diskon ${discountPct}% pada ${items.length} SKU slow-moving menghasilkan margin bersih rata-rata ${avgNetMarginPct}% dan potensi arus kas masuk Rp ${projectedCashUnlockIdr.toLocaleString('id-ID')}.`,
    discountPct,
    quotaUnits,
    items,
    avgNetMarginPct,
    projectedCashUnlockIdr,
  };
}

export function toolEvaluateResellerCredit(
  state: WorkspaceState,
  args: { creditRequestId?: string; promptHint?: string }
): {
  summary: string;
  creditRequest: B2BCreditRequest;
  riskScore: number;
  recommendedLimitIdr: number;
  recommendedDepositPct: number;
  riskNotes: string;
} {
  const pending = state.creditRequests.filter((c) => c.status === 'PENDING');
  let target =
    pending.find((c) => c.id === args.creditRequestId) ||
    pending.find((c) =>
      args.promptHint
        ? c.resellerName.toLowerCase().includes(args.promptHint.toLowerCase())
        : false
    ) ||
    pending[0] ||
    state.creditRequests[0];

  const baseScore = target.tier === 'TIER_A' ? 88 : target.tier === 'TIER_B' ? 71 : 55;
  const latePenalty = target.latePayments90d * 14;
  const arPenalty = target.outstandingArIdr > 1500000 ? 8 : 0;
  const riskScore = Math.max(30, baseScore - latePenalty - arPenalty);

  const recommendedDepositPct = riskScore >= 80 ? 0 : riskScore >= 60 ? 30 : 50;
  const recommendedLimitIdr =
    riskScore >= 80
      ? target.requestedAmountIdr
      : Math.round((target.requestedAmountIdr * 0.85) / 100000) * 100000;

  const riskNotes =
    target.latePayments90d > 0
      ? `Reseller ${target.resellerName} memiliki ${target.latePayments90d} keterlambatan dalam 90 hari & AR berjalan Rp ${target.outstandingArIdr.toLocaleString('id-ID')}. Disarankan DP ${recommendedDepositPct}% sebelum rilis barang.`
      : `Reseller ${target.resellerName} berstatus ${target.tier} dengan rekam jejak pembayaran bersih (${target.historicalOrdersCount} order selesai).`;

  return {
    summary: `Skor kelayakan kredit ${target.resellerName}: ${riskScore}/100. Rekomendasi limit Rp ${recommendedLimitIdr.toLocaleString('id-ID')} dengan syarat DP ${recommendedDepositPct}%.`,
    creditRequest: target,
    riskScore,
    recommendedLimitIdr,
    recommendedDepositPct,
    riskNotes,
  };
}

export function toolGenerateStructuredDocument(
  state: WorkspaceState,
  docInput: Omit<GeneratedDocument, 'id' | 'createdAt'>
): GeneratedDocument {
  const doc: GeneratedDocument = {
    ...docInput,
    id: `doc-${randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  state.documents.unshift(doc);
  return doc;
}

export async function dispatchWebhookNotification(
  state: WorkspaceState,
  eventName: string,
  payload: Record<string, unknown>
): Promise<WebhookDelivery[]> {
  const deliveries: WebhookDelivery[] = [];
  const startBuiltin = Date.now();

  const builtinDelivery: WebhookDelivery = {
    id: `wh-${randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    eventName,
    targetUrl: '/api/webhooks/inbox',
    mode: 'builtin_inbox',
    statusCode: 200,
    latencyMs: Math.max(4, Date.now() - startBuiltin + 6),
    success: true,
    payload,
    responseBody: {
      accepted: true,
      receiver: 'NiagaPilot Supplier & Channel Gateway Simulator',
      eventName,
    },
  };
  state.webhooks.unshift(builtinDelivery);
  deliveries.push(builtinDelivery);

  const extUrl = state.policy.externalWebhookUrl.trim();
  if (extUrl && (extUrl.startsWith('https://') || extUrl.startsWith('http://'))) {
    const started = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(extUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-NiagaPilot-Event': eventName },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const extDelivery: WebhookDelivery = {
        id: `wh-${randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        eventName,
        targetUrl: extUrl,
        mode: 'external_http',
        statusCode: res.status,
        latencyMs: Date.now() - started,
        success: res.ok,
        payload,
        responseBody: { statusText: res.statusText },
      };
      state.webhooks.unshift(extDelivery);
      deliveries.push(extDelivery);
    } catch (err) {
      const extDelivery: WebhookDelivery = {
        id: `wh-${randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        eventName,
        targetUrl: extUrl,
        mode: 'external_http',
        statusCode: 502,
        latencyMs: Date.now() - started,
        success: false,
        payload,
        responseBody: { error: err instanceof Error ? err.message : 'Webhook request failed' },
      };
      state.webhooks.unshift(extDelivery);
      deliveries.push(extDelivery);
    }
  }

  return deliveries;
}

export async function executeCriticalActionPayload(
  state: WorkspaceState,
  payload: CheckpointPayload,
  actorName: string,
  actorRole: DemoRole,
  editedByHuman: boolean,
  draftDocNumber?: string
): Promise<{ summary: string; webhooks: WebhookDelivery[]; referenceNumber: string }> {
  if (payload.actionType === 'CREATE_PURCHASE_ORDER') {
    const poNumber = draftDocNumber || `PO-2026-${String(state.purchaseOrders.length + 14).padStart(3, '0')}`;
    const totalIdr = payload.items.reduce((sum, i) => sum + i.qty * i.unitPriceIdr, 0);
    const normalizedItems = payload.items.map((i) => ({
      ...i,
      subtotalIdr: i.qty * i.unitPriceIdr,
    }));

    const webhooks = await dispatchWebhookNotification(state, 'purchase_order.dispatched', {
      poNumber,
      supplierId: payload.supplierId,
      supplierName: payload.supplierName,
      items: normalizedItems,
      totalIdr,
      approvedBy: actorName,
      approvedRole: actorRole,
      editedByHuman,
      notes: payload.notes,
    });

    state.cashflow.reservedCashIdr += totalIdr;
    state.purchaseOrders.unshift({
      id: `po-${randomUUID().slice(0, 8)}`,
      poNumber,
      supplierId: payload.supplierId,
      supplierName: payload.supplierName,
      items: normalizedItems,
      totalIdr,
      status: 'DISPATCHED',
      notes: payload.notes,
      createdAt: new Date().toISOString(),
      approvedBy: actorName,
      editedByHuman,
      webhookReceiptId: webhooks[0]?.id,
    });

    const doc = state.documents.find((d) => d.docNumber === poNumber);
    if (doc) {
      doc.status = 'FINALIZED';
      doc.totalIdr = totalIdr;
      doc.lineItems = normalizedItems.map((i) => ({
        code: i.sku,
        label: i.name,
        qty: i.qty,
        unitValueIdr: i.unitPriceIdr,
        subtotalIdr: i.subtotalIdr,
      }));
      doc.metadata = {
        ...doc.metadata,
        approvedBy: actorName,
        editedByHuman,
        webhookStatus: webhooks[0]?.statusCode || 200,
      };
    }

    return {
      referenceNumber: poNumber,
      webhooks,
      summary: `PO ${poNumber} ke ${payload.supplierName} senilai Rp ${totalIdr.toLocaleString('id-ID')} resmi diterbitkan & webhook terkirim.`,
    };
  }

  if (payload.actionType === 'PUBLISH_MARKETPLACE_PROMO') {
    const campaignCode = draftDocNumber || `PRM-2026-${String(state.promoCampaigns.length + 11).padStart(2, '0')}`;

    for (const promoItem of payload.items) {
      const inv = state.inventory.find((s) => s.sku === promoItem.sku);
      if (inv) {
        inv.promoDiscountPct = payload.discountPct;
      }
    }

    const webhooks = await dispatchWebhookNotification(state, 'marketplace_promo.published', {
      campaignCode,
      title: payload.title,
      channels: payload.channels,
      discountPct: payload.discountPct,
      quotaUnits: payload.quotaUnits,
      items: payload.items,
      approvedBy: actorName,
      editedByHuman,
    });

    state.promoCampaigns.unshift({
      id: `prm-${randomUUID().slice(0, 8)}`,
      campaignCode,
      title: payload.title,
      channels: payload.channels,
      quotaUnits: payload.quotaUnits,
      items: payload.items,
      avgNetMarginPct: payload.avgNetMarginPct,
      status: 'LIVE',
      createdAt: new Date().toISOString(),
      approvedBy: actorName,
      editedByHuman,
    });

    const doc = state.documents.find((d) => d.docNumber === campaignCode);
    if (doc) {
      doc.status = 'FINALIZED';
      doc.metadata = {
        ...doc.metadata,
        discountPct: payload.discountPct,
        quotaUnits: payload.quotaUnits,
        approvedBy: actorName,
        editedByHuman,
      };
    }

    return {
      referenceNumber: campaignCode,
      webhooks,
      summary: `Kampanye promo ${campaignCode} (${payload.discountPct}% di ${payload.channels.join(' & ')}) aktif & disinkronkan via webhook.`,
    };
  }

  // AUTHORIZE_B2B_CREDIT
  const memoNumber = draftDocNumber || `CRD-2026-${String(state.creditRequests.length + 20).padStart(2, '0')}`;
  const reqItem = state.creditRequests.find((c) => c.id === payload.creditRequestId);
  if (reqItem) {
    reqItem.status = 'APPROVED';
    reqItem.requestedAmountIdr = payload.approvedLimitIdr;
    reqItem.paymentTermsDays = payload.paymentTermsDays;
  }
  const netReceivable = Math.round(
    payload.approvedLimitIdr * ((100 - payload.requireDepositPct) / 100)
  );
  const depositCollected = payload.approvedLimitIdr - netReceivable;
  state.cashflow.operatingCashIdr += depositCollected;
  state.cashflow.pendingReceivablesIdr += netReceivable;

  const webhooks = await dispatchWebhookNotification(state, 'b2b_credit.authorized', {
    memoNumber,
    resellerName: payload.resellerName,
    approvedLimitIdr: payload.approvedLimitIdr,
    paymentTermsDays: payload.paymentTermsDays,
    requireDepositPct: payload.requireDepositPct,
    depositCollectedIdr: depositCollected,
    approvedBy: actorName,
    editedByHuman,
  });

  const doc = state.documents.find((d) => d.docNumber === memoNumber);
  if (doc) {
    doc.status = 'FINALIZED';
    doc.totalIdr = payload.approvedLimitIdr;
    doc.metadata = {
      ...doc.metadata,
      depositPct: payload.requireDepositPct,
      termsDays: payload.paymentTermsDays,
      approvedBy: actorName,
      editedByHuman,
    };
  }

  return {
    referenceNumber: memoNumber,
    webhooks,
    summary: `Kredit B2B ${payload.resellerName} disetujui (limit Rp ${payload.approvedLimitIdr.toLocaleString('id-ID')}, DP ${payload.requireDepositPct}%, Net-${payload.paymentTermsDays}) & notifikasi webhook terkirim.`,
  };
}

export function extractActionPayloadFromFinal(
  payload: CheckpointPayload
): PurchaseOrderActionPayload | PromoActionPayload | CreditActionPayload {
  return payload;
}
