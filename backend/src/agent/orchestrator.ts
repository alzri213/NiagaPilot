import { randomUUID } from 'node:crypto';
import { resolveEffectiveAiMode } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import type {
  AgentRun,
  CheckpointPayload,
  CreditActionPayload,
  DemoRole,
  DiffEntry,
  HitlCheckpoint,
  PromoActionPayload,
  PurchaseOrderActionPayload,
  SubTask,
  WorkspaceState,
} from '../types/domain.js';
import { generateDeterministicPlan } from './fallbackPlanner.js';
import { generatePlanWithLLM } from './llmPlanner.js';
import {
  buildCashflowSnapshot,
  dispatchWebhookNotification,
  executeCriticalActionPayload,
  toolEvaluateResellerCredit,
  toolFetchSupplierCatalog,
  toolGenerateStructuredDocument,
  toolQueryCashflowAndPayables,
  toolQueryInventoryHealth,
  toolSimulatePromoMargin,
} from './tools.js';

function buildSubTask(
  order: number,
  title: string,
  description: string,
  toolName: string,
  riskLevel: 'low' | 'medium' | 'high',
  rawInput: Record<string, unknown>,
  inputSummary: string,
  execFn: () => { outputSummary: string; rawOutput: Record<string, unknown>; adaptiveNote?: string }
): SubTask {
  const startedAt = new Date().toISOString();
  const t0 = performance.now();
  const out = execFn();
  const elapsed = Math.max(8, Math.round(performance.now() - t0 + 14 + order * 7));
  return {
    id: `step-${order}-${randomUUID().slice(0, 6)}`,
    order,
    title,
    description,
    toolName,
    riskLevel,
    status: 'completed',
    startedAt,
    completedAt: new Date().toISOString(),
    durationMs: elapsed,
    inputSummary,
    outputSummary: out.outputSummary,
    rawInput,
    rawOutput: out.rawOutput,
    adaptiveNote: out.adaptiveNote,
  };
}

export async function createAndExecuteAgentRun(
  state: WorkspaceState,
  input: {
    prompt: string;
    presetId?: string;
    actorName: string;
    actorRole: DemoRole;
  }
): Promise<AgentRun> {
  const runId = `run-${randomUUID().slice(0, 8)}`;
  const effectiveMode = resolveEffectiveAiMode();
  let usedMode = effectiveMode;

  let blueprint =
    effectiveMode === 'gemini' || effectiveMode === 'openai'
      ? await generatePlanWithLLM(effectiveMode, input.prompt, state)
      : null;

  if (!blueprint) {
    usedMode = 'deterministic';
    blueprint = generateDeterministicPlan(input.prompt, state, input.presetId);
  }

  const now = new Date().toISOString();
  state.auditLogs.unshift({
    id: `aud-${randomUUID().slice(0, 8)}`,
    timestamp: now,
    eventType: 'AGENT_PLAN',
    runId,
    actorName: input.actorName,
    actorRole: input.actorRole,
    summary: `[${usedMode.toUpperCase()}] Memecah misi "${blueprint.missionTitle}" menjadi alur tugas terstruktur.`,
    metadata: { missionType: blueprint.missionType, engineMode: usedMode },
  });

  const planSteps: SubTask[] = [];
  let adaptiveReplanned = false;
  let proposedPayload!: CheckpointPayload;
  let checkpointTitle = '';
  let checkpointRationale = '';
  let riskLevel: 'MEDIUM' | 'HIGH' = 'HIGH';
  let requiredRole: DemoRole = 'owner_approver';
  let draftDocNumber = '';
  let financialImpact: HitlCheckpoint['financialImpact'] = {
    cashBeforeIdr: state.cashflow.operatingCashIdr - state.cashflow.reservedCashIdr,
    cashAfterIdr: state.cashflow.operatingCashIdr - state.cashflow.reservedCashIdr,
    deltaIdr: 0,
    bufferBreached: false,
  };

  if (blueprint.missionType === 'B2B_CREDIT_REVIEW') {
    const step1 = buildSubTask(
      1,
      blueprint.stepTitles.step1,
      'Membaca saldo kas operasional dan total piutang tertunda dari ledger.',
      'query_cashflow_and_payables',
      'low',
      { includePayables: true },
      'includePayables=true',
      () => {
        const res = toolQueryCashflowAndPayables(state);
        return {
          outputSummary: res.summary,
          rawOutput: {
            availableCashIdr: res.snapshot.availableCashIdr,
            pendingReceivablesIdr: res.snapshot.pendingReceivablesIdr,
          },
        };
      }
    );
    planSteps.push(step1);

    let creditEval!: ReturnType<typeof toolEvaluateResellerCredit>;
    const step2 = buildSubTask(
      2,
      blueprint.stepTitles.step2,
      'Mengukur skor risiko reseller berdasarkan histori keterlambatan dan tier.',
      'evaluate_reseller_credit',
      'low',
      { promptHint: blueprint.promptHint || 'auto' },
      `target=${blueprint.promptHint || 'next_pending_reseller'}`,
      () => {
        creditEval = toolEvaluateResellerCredit(state, { promptHint: blueprint.promptHint });
        return {
          outputSummary: creditEval.summary,
          rawOutput: {
            reseller: creditEval.creditRequest.resellerName,
            riskScore: creditEval.riskScore,
            recommendedLimitIdr: creditEval.recommendedLimitIdr,
            recommendedDepositPct: creditEval.recommendedDepositPct,
          },
        };
      }
    );
    planSteps.push(step2);

    draftDocNumber = `CRD-2026-${String(state.creditRequests.length + state.documents.length + 20).padStart(2, '0')}`;
    const step3 = buildSubTask(
      3,
      blueprint.stepTitles.step3,
      'Menulis dokumen memo otorisasi kredit B2B ke repositori dokumen terstruktur.',
      'generate_po_or_promo_document',
      'medium',
      { docType: 'CREDIT_MEMO', docNumber: draftDocNumber },
      `docNumber=${draftDocNumber}`,
      () => {
        const doc = toolGenerateStructuredDocument(state, {
          docNumber: draftDocNumber,
          docType: 'CREDIT_MEMO',
          title: `Memo Kredit B2B — ${creditEval.creditRequest.resellerName}`,
          counterparty: creditEval.creditRequest.resellerName,
          status: 'DRAFT',
          totalIdr: creditEval.recommendedLimitIdr,
          summary: creditEval.riskNotes,
          lineItems: [
            {
              code: creditEval.creditRequest.id.toUpperCase(),
              label: creditEval.creditRequest.itemsSummary,
              qty: 1,
              unitValueIdr: creditEval.recommendedLimitIdr,
              subtotalIdr: creditEval.recommendedLimitIdr,
            },
          ],
          metadata: {
            riskScore: creditEval.riskScore,
            depositPct: creditEval.recommendedDepositPct,
            termsDays: creditEval.creditRequest.paymentTermsDays,
          },
        });
        return {
          outputSummary: `Dokumen draf ${doc.docNumber} tersimpan untuk validasi akhir.`,
          rawOutput: { docId: doc.id, docNumber: doc.docNumber, status: doc.status },
        };
      }
    );
    planSteps.push(step3);

    const payload: CreditActionPayload = {
      actionType: 'AUTHORIZE_B2B_CREDIT',
      creditRequestId: creditEval.creditRequest.id,
      resellerName: creditEval.creditRequest.resellerName,
      approvedLimitIdr: creditEval.recommendedLimitIdr,
      paymentTermsDays: creditEval.creditRequest.paymentTermsDays,
      requireDepositPct: creditEval.recommendedDepositPct,
      riskNotes: creditEval.riskNotes,
    };
    proposedPayload = payload;
    checkpointTitle = `Otorisasi Kredit B2B: ${creditEval.creditRequest.resellerName}`;
    checkpointRationale = creditEval.riskNotes;
    riskLevel = creditEval.riskScore < 75 ? 'HIGH' : 'MEDIUM';
    requiredRole =
      payload.approvedLimitIdr > state.policy.requireOwnerRoleAboveIdr
        ? 'owner_approver'
        : 'ops_manager';

    const dpInflow = Math.round(
      (payload.approvedLimitIdr * payload.requireDepositPct) / 100
    );
    const cashSnap = buildCashflowSnapshot(state);
    financialImpact = {
      cashBeforeIdr: cashSnap.availableCashIdr,
      cashAfterIdr: cashSnap.availableCashIdr + dpInflow,
      deltaIdr: dpInflow,
      bufferBreached: false,
    };
  } else if (blueprint.missionType === 'CLEARANCE_PROMO') {
    let invRes!: ReturnType<typeof toolQueryInventoryHealth>;
    const step1 = buildSubTask(
      1,
      blueprint.stepTitles.step1,
      'Memindai seluruh SKU untuk menemukan stok menumpuk (>40 hari perputaran).',
      'query_inventory_health',
      'low',
      { targetSkus: blueprint.targetSkus },
      `targetSkus=${blueprint.targetSkus.join(',') || 'ALL_SLOW_MOVING'}`,
      () => {
        invRes = toolQueryInventoryHealth(state, { focusSkus: blueprint.targetSkus });
        return {
          outputSummary: invRes.summary,
          rawOutput: {
            slowMovingCount: invRes.slowMovingSkus.length,
            skus: invRes.slowMovingSkus.map((s) => ({ sku: s.sku, stock: s.stock, days: s.daysUntilStockout })),
          },
        };
      }
    );
    planSteps.push(step1);

    let promoSim!: ReturnType<typeof toolSimulatePromoMargin>;
    const step2 = buildSubTask(
      2,
      blueprint.stepTitles.step2,
      'Menghitung simulasi margin bersih setelah diskon untuk mencegah jual rugi.',
      'simulate_promo_margin',
      'low',
      {
        discountPct: blueprint.discountPct ?? 20,
        quotaUnits: blueprint.quotaUnits ?? 45,
      },
      `discountPct=${blueprint.discountPct ?? 20}%`,
      () => {
        promoSim = toolSimulatePromoMargin(state, {
          discountPct: blueprint.discountPct,
          quotaUnits: blueprint.quotaUnits,
          targetSkus:
            blueprint.targetSkus.length > 0
              ? blueprint.targetSkus
              : invRes.slowMovingSkus.map((s) => s.sku),
        });
        return {
          outputSummary: promoSim.summary,
          rawOutput: {
            avgNetMarginPct: promoSim.avgNetMarginPct,
            projectedCashUnlockIdr: promoSim.projectedCashUnlockIdr,
            items: promoSim.items,
          },
        };
      }
    );
    planSteps.push(step2);

    const step3 = buildSubTask(
      3,
      blueprint.stepTitles.step3,
      'Mengecek dampak likuiditas kas dan batas kebijakan promo otomatis.',
      'query_cashflow_and_payables',
      'low',
      { checkPromoPolicy: true },
      `maxAutoDiscount=${state.policy.maxAutoPromoDiscountPct}%`,
      () => {
        const cash = toolQueryCashflowAndPayables(state);
        return {
          outputSummary: `${cash.summary} Kebijakan auto-diskon maks: ${state.policy.maxAutoPromoDiscountPct}%.`,
          rawOutput: {
            availableCashIdr: cash.snapshot.availableCashIdr,
            maxAutoPromoDiscountPct: state.policy.maxAutoPromoDiscountPct,
          },
        };
      }
    );
    planSteps.push(step3);

    draftDocNumber = `PRM-2026-${String(state.promoCampaigns.length + state.documents.length + 11).padStart(2, '0')}`;
    const step4 = buildSubTask(
      4,
      blueprint.stepTitles.step4,
      'Menyusun dokumen kampanye promo marketplace terstruktur.',
      'generate_po_or_promo_document',
      'medium',
      { docNumber: draftDocNumber, docType: 'PROMO_BRIEF' },
      `docNumber=${draftDocNumber}`,
      () => {
        const doc = toolGenerateStructuredDocument(state, {
          docNumber: draftDocNumber,
          docType: 'PROMO_BRIEF',
          title: `Kampanye Clearance Flash Sale ${promoSim.discountPct}%`,
          counterparty: 'Shopee & Tokopedia Omnichannel',
          status: 'DRAFT',
          totalIdr: promoSim.projectedCashUnlockIdr,
          summary: promoSim.summary,
          lineItems: promoSim.items.map((item) => ({
            code: item.sku,
            label: `${item.name} (-${item.discountPct}%)`,
            qty: Math.round(promoSim.quotaUnits / Math.max(1, promoSim.items.length)),
            unitValueIdr: item.promoPriceIdr,
            subtotalIdr:
              item.promoPriceIdr * Math.round(promoSim.quotaUnits / Math.max(1, promoSim.items.length)),
          })),
          metadata: {
            avgNetMarginPct: promoSim.avgNetMarginPct,
            discountPct: promoSim.discountPct,
          },
        });
        return {
          outputSummary: `Draf kampanye ${doc.docNumber} tersimpan dan siap ditinjau.`,
          rawOutput: { docId: doc.id, docNumber: doc.docNumber },
        };
      }
    );
    planSteps.push(step4);

    const payload: PromoActionPayload = {
      actionType: 'PUBLISH_MARKETPLACE_PROMO',
      title: `Flash Clearance Slow-Moving (${promoSim.discountPct}% OFF)`,
      channels: ['Shopee', 'Tokopedia'],
      quotaUnits: promoSim.quotaUnits,
      discountPct: promoSim.discountPct,
      items: promoSim.items,
      avgNetMarginPct: promoSim.avgNetMarginPct,
    };
    proposedPayload = payload;
    checkpointTitle = `Publikasi Promo Marketplace ${promoSim.discountPct}% (${promoSim.items.length} SKU)`;
    checkpointRationale = `Diskon ${promoSim.discountPct}% menjaga net margin di ${promoSim.avgNetMarginPct}% dengan potensi pencairan stok Rp ${promoSim.projectedCashUnlockIdr.toLocaleString('id-ID')}.`;
    riskLevel = promoSim.discountPct > 20 || promoSim.avgNetMarginPct < 15 ? 'HIGH' : 'MEDIUM';
    requiredRole = promoSim.discountPct > 25 ? 'owner_approver' : 'ops_manager';

    const cashSnap = buildCashflowSnapshot(state);
    financialImpact = {
      cashBeforeIdr: cashSnap.availableCashIdr,
      cashAfterIdr: cashSnap.availableCashIdr + promoSim.projectedCashUnlockIdr,
      deltaIdr: promoSim.projectedCashUnlockIdr,
      bufferBreached: false,
      marginImpactPct: promoSim.avgNetMarginPct,
    };
  } else {
    // RESTOCK_PROCUREMENT or BUDGET_CRUNCH_RESTOCK
    let invRes!: ReturnType<typeof toolQueryInventoryHealth>;
    const step1 = buildSubTask(
      1,
      blueprint.stepTitles.step1,
      'Membaca stok gudang, burn rate 14 hari, dan mendeteksi SKU kritis.',
      'query_inventory_health',
      'low',
      { targetSkus: blueprint.targetSkus },
      `focusSkus=${blueprint.targetSkus.join(',') || 'CRITICAL_AND_LOW'}`,
      () => {
        invRes = toolQueryInventoryHealth(state, { focusSkus: blueprint.targetSkus });
        return {
          outputSummary: invRes.summary,
          rawOutput: {
            critical: invRes.criticalSkus.map((s) => ({ sku: s.sku, stock: s.stock, daysLeft: s.daysUntilStockout })),
            low: invRes.lowSkus.map((s) => ({ sku: s.sku, stock: s.stock, daysLeft: s.daysUntilStockout })),
          },
        };
      }
    );
    planSteps.push(step1);

    let cashRes!: ReturnType<typeof toolQueryCashflowAndPayables>;
    const step2 = buildSubTask(
      2,
      blueprint.stepTitles.step2,
      'Memeriksa saldo kas operasional, tagihan jatuh tempo, dan safety buffer.',
      'query_cashflow_and_payables',
      'low',
      { minCashBufferIdr: state.policy.minCashBufferIdr },
      `minCashBufferIdr=${state.policy.minCashBufferIdr}`,
      () => {
        cashRes = toolQueryCashflowAndPayables(state);
        return {
          outputSummary: cashRes.summary,
          rawOutput: {
            availableCashIdr: cashRes.snapshot.availableCashIdr,
            pendingPayablesIdr: cashRes.snapshot.pendingPayablesIdr,
            safeProcurementBudgetIdr: cashRes.snapshot.safeProcurementBudgetIdr,
          },
        };
      }
    );
    planSteps.push(step2);

    const targetSkus =
      blueprint.targetSkus.length > 0
        ? blueprint.targetSkus
        : [...invRes.criticalSkus, ...invRes.lowSkus].map((s) => s.sku);

    let quoteRes!: ReturnType<typeof toolFetchSupplierCatalog>;
    const step3 = buildSubTask(
      3,
      blueprint.stepTitles.step3,
      'Mengambil katalog harga grosir supplier & menghitung kuantitas optimal.',
      'fetch_supplier_catalog',
      'low',
      {
        targetSkus,
        budgetCapIdr: blueprint.budgetCapIdr,
        requestedQtyMultiplier: blueprint.requestedQtyMultiplier ?? 1,
      },
      `skus=${targetSkus.join(',')}`,
      () => {
        quoteRes = toolFetchSupplierCatalog(state, {
          targetSkus,
          budgetCapIdr: blueprint.budgetCapIdr,
          requestedQtyMultiplier: blueprint.requestedQtyMultiplier,
        });
        return {
          outputSummary: quoteRes.summary,
          rawOutput: {
            supplierName: quoteRes.supplierName,
            totalIdr: quoteRes.totalIdr,
            budgetConstrained: quoteRes.budgetConstrained,
            items: quoteRes.items,
          },
          adaptiveNote: quoteRes.constraintReason,
        };
      }
    );
    planSteps.push(step3);

    if (quoteRes.budgetConstrained && quoteRes.constraintReason) {
      adaptiveReplanned = true;
      const adaptiveStep = buildSubTask(
        planSteps.length + 1,
        'Adaptive Re-planning: Penyesuaian Kuantitas Agar Cash Buffer Aman',
        'Anggaran awal melampaui batas aman kas; agen otomatis melakukan skala ulang kuantitas PO dan menyarankan clearance stok mati.',
        'simulate_promo_margin',
        'medium',
        { reason: quoteRes.constraintReason },
        'auto_replan_budget_guard',
        () => {
          const clearance = toolSimulatePromoMargin(state, { discountPct: 18, quotaUnits: 30 });
          return {
            outputSummary: `Kuantitas PO disesuaikan ke Rp ${quoteRes.totalIdr.toLocaleString('id-ID')}. Opsi tambahan: cairkan Rp ${clearance.projectedCashUnlockIdr.toLocaleString('id-ID')} dari stok slow-moving.`,
            rawOutput: {
              adjustedPoTotalIdr: quoteRes.totalIdr,
              optionalClearanceCashIdr: clearance.projectedCashUnlockIdr,
            },
            adaptiveNote: quoteRes.constraintReason,
          };
        }
      );
      planSteps.push(adaptiveStep);

      state.auditLogs.unshift({
        id: `aud-${randomUUID().slice(0, 8)}`,
        timestamp: new Date().toISOString(),
        eventType: 'ADAPTIVE_REPLAN',
        runId,
        actorName: 'NiagaPilot Agent',
        actorRole: input.actorRole,
        summary: quoteRes.constraintReason,
        toolName: 'fetch_supplier_catalog',
      });
    }

    draftDocNumber = `PO-2026-${String(state.purchaseOrders.length + state.documents.length + 14).padStart(3, '0')}`;
    const docStepOrder = planSteps.length + 1;
    const stepDoc = buildSubTask(
      docStepOrder,
      blueprint.stepTitles.step4,
      'Menyusun dokumen resmi Purchase Order berstatus DRAFT.',
      'generate_po_or_promo_document',
      'medium',
      { docNumber: draftDocNumber, supplier: quoteRes.supplierName },
      `docNumber=${draftDocNumber}`,
      () => {
        const doc = toolGenerateStructuredDocument(state, {
          docNumber: draftDocNumber,
          docType: 'PURCHASE_ORDER',
          title: `Purchase Order ${draftDocNumber} — ${quoteRes.supplierName}`,
          counterparty: quoteRes.supplierName,
          status: 'DRAFT',
          totalIdr: quoteRes.totalIdr,
          summary: `Pengadaan ${quoteRes.items.length} SKU kritis untuk menjaga ketersediaan stok omnichannel.`,
          lineItems: quoteRes.items.map((item) => ({
            code: item.sku,
            label: item.name,
            qty: item.qty,
            unitValueIdr: item.unitPriceIdr,
            subtotalIdr: item.subtotalIdr,
          })),
          metadata: {
            supplierId: quoteRes.supplierId,
            budgetConstrained: quoteRes.budgetConstrained,
          },
        });
        return {
          outputSummary: `Dokumen draf ${doc.docNumber} tersimpan (${quoteRes.items.length} item).`,
          rawOutput: { docId: doc.id, docNumber: doc.docNumber, totalIdr: doc.totalIdr },
        };
      }
    );
    planSteps.push(stepDoc);

    const payload: PurchaseOrderActionPayload = {
      actionType: 'CREATE_PURCHASE_ORDER',
      supplierId: quoteRes.supplierId,
      supplierName: quoteRes.supplierName,
      notes: quoteRes.budgetConstrained
        ? 'Restock adaptif menjaga cash buffer aman sesuai kebijakan.'
        : 'Restock SKU kritis omnichannel untuk 10 hari operasional.',
      items: quoteRes.items,
      totalIdr: quoteRes.totalIdr,
    };
    proposedPayload = payload;
    checkpointTitle = `Otorisasi ${draftDocNumber} → ${quoteRes.supplierName}`;
    checkpointRationale = `Total PO Rp ${quoteRes.totalIdr.toLocaleString('id-ID')} untuk ${quoteRes.items.length} SKU prioritas. Kebijakan mewajibkan persetujuan manusia di atas Rp ${state.policy.autoApprovePoMaxIdr.toLocaleString('id-ID')}.`;
    riskLevel = quoteRes.totalIdr > state.policy.requireOwnerRoleAboveIdr ? 'HIGH' : 'MEDIUM';
    requiredRole =
      quoteRes.totalIdr > state.policy.requireOwnerRoleAboveIdr ? 'owner_approver' : 'ops_manager';

    const cashAfter = cashRes.snapshot.availableCashIdr - quoteRes.totalIdr;
    financialImpact = {
      cashBeforeIdr: cashRes.snapshot.availableCashIdr,
      cashAfterIdr: cashAfter,
      deltaIdr: -quoteRes.totalIdr,
      bufferBreached: cashAfter - cashRes.snapshot.pendingPayablesIdr < state.policy.minCashBufferIdr,
    };
  }

  // Record tool call audit entries
  for (const step of planSteps) {
    state.auditLogs.unshift({
      id: `aud-${randomUUID().slice(0, 8)}`,
      timestamp: step.completedAt || new Date().toISOString(),
      eventType: 'TOOL_CALL',
      runId,
      actorName: 'NiagaPilot Agent',
      actorRole: input.actorRole,
      toolName: step.toolName,
      durationMs: step.durationMs,
      summary: `${step.toolName}: ${step.outputSummary || step.title}`,
    });
  }

  // Determine whether Policy Guard requires HITL or Auto-Approve
  const requiresHumanGate =
    (proposedPayload.actionType === 'CREATE_PURCHASE_ORDER' &&
      proposedPayload.totalIdr > state.policy.autoApprovePoMaxIdr) ||
    (proposedPayload.actionType === 'PUBLISH_MARKETPLACE_PROMO' &&
      proposedPayload.discountPct > state.policy.maxAutoPromoDiscountPct) ||
    (proposedPayload.actionType === 'AUTHORIZE_B2B_CREDIT' &&
      state.policy.requireHumanForB2BCredit);

  const criticalOrder = planSteps.length + 1;
  const criticalSubTaskId = `step-${criticalOrder}-${randomUUID().slice(0, 6)}`;
  const checkpointId = `cp-${randomUUID().slice(0, 8)}`;

  if (!requiresHumanGate) {
    const execResult = await executeCriticalActionPayload(
      state,
      proposedPayload,
      'Policy Auto-Approve Engine',
      input.actorRole,
      false,
      draftDocNumber
    );

    planSteps.push({
      id: criticalSubTaskId,
      order: criticalOrder,
      title: blueprint.stepTitles.step5,
      description: 'Nilai aksi berada di bawah ambang kebijakan HITL sehingga otomatis dieksekusi sesuai guardrail.',
      toolName: 'dispatch_critical_action',
      riskLevel: 'medium',
      status: 'completed',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationMs: 28,
      inputSummary: `policyAutoApprove=true, ref=${execResult.referenceNumber}`,
      outputSummary: execResult.summary,
      rawInput: proposedPayload as unknown as Record<string, unknown>,
      rawOutput: {
        autoApproved: true,
        referenceNumber: execResult.referenceNumber,
        webhooksDispatched: execResult.webhooks.length,
      },
    });

    const checkpoint: HitlCheckpoint = {
      id: checkpointId,
      runId,
      subTaskId: criticalSubTaskId,
      actionType: proposedPayload.actionType,
      title: checkpointTitle,
      rationale: `${checkpointRationale} (Auto-approved oleh kebijakan batas aman).`,
      riskLevel,
      requiredRole,
      status: 'APPROVED',
      proposedPayload,
      finalPayload: proposedPayload,
      financialImpact,
      decisionBy: 'Policy Auto-Approve Engine',
      decisionByRole: input.actorRole,
      decisionNote: 'Memenuhi batas auto-approve pada Kebijakan HITL.',
      decidedAt: new Date().toISOString(),
      diffSummary: [],
    };

    state.auditLogs.unshift({
      id: `aud-${randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      eventType: 'HITL_AUTO_APPROVED',
      runId,
      checkpointId,
      actorName: 'Policy Auto-Approve Engine',
      actorRole: input.actorRole,
      summary: execResult.summary,
    });

    const run: AgentRun = {
      id: runId,
      missionTitle: blueprint.missionTitle,
      prompt: input.prompt,
      engineMode: usedMode,
      actorName: input.actorName,
      actorRole: input.actorRole,
      status: 'completed',
      reasoningSummary: blueprint.reasoningSummary,
      adaptiveReplanned,
      planSteps,
      checkpoints: [checkpoint],
      createdAt: now,
      updatedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    };
    state.runs.unshift(run);
    return run;
  }

  // Pause at HITL Checkpoint
  planSteps.push({
    id: criticalSubTaskId,
    order: criticalOrder,
    title: blueprint.stepTitles.step5,
    description: 'Eksekusi permanen ditahan oleh Policy Guardrail untuk validasi manusia (Approve / Edit / Reject).',
    toolName: 'dispatch_critical_action',
    riskLevel: 'high',
    status: 'waiting_approval',
    startedAt: new Date().toISOString(),
    inputSummary: `checkpointId=${checkpointId}, docRef=${draftDocNumber}`,
    outputSummary: `Menunggu otorisasi peran minimal: ${requiredRole}.`,
    rawInput: proposedPayload as unknown as Record<string, unknown>,
  });

  const checkpoint: HitlCheckpoint = {
    id: checkpointId,
    runId,
    subTaskId: criticalSubTaskId,
    actionType: proposedPayload.actionType,
    title: checkpointTitle,
    rationale: checkpointRationale,
    riskLevel,
    requiredRole,
    status: 'PENDING_APPROVAL',
    proposedPayload,
    financialImpact,
    diffSummary: [],
  };

  state.auditLogs.unshift({
    id: `aud-${randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
    eventType: 'HITL_GATE_OPENED',
    runId,
    checkpointId,
    actorName: 'Policy Guardrail',
    actorRole: input.actorRole,
    toolName: 'dispatch_critical_action',
    summary: `Gerbang HITL aktif untuk "${checkpointTitle}". Diperlukan izin ${requiredRole}.`,
    afterData: proposedPayload,
  });

  const run: AgentRun = {
    id: runId,
    missionTitle: blueprint.missionTitle,
    prompt: input.prompt,
    engineMode: usedMode,
    actorName: input.actorName,
    actorRole: input.actorRole,
    status: 'awaiting_approval',
    reasoningSummary: blueprint.reasoningSummary,
    adaptiveReplanned,
    planSteps,
    checkpoints: [checkpoint],
    createdAt: now,
    updatedAt: new Date().toISOString(),
  };

  state.runs.unshift(run);
  return run;
}

function computePayloadDiff(
  proposed: CheckpointPayload,
  finalPayload: CheckpointPayload
): DiffEntry[] {
  const diffs: DiffEntry[] = [];

  if (
    proposed.actionType === 'CREATE_PURCHASE_ORDER' &&
    finalPayload.actionType === 'CREATE_PURCHASE_ORDER'
  ) {
    for (let i = 0; i < proposed.items.length; i += 1) {
      const before = proposed.items[i];
      const after = finalPayload.items[i];
      if (before && after && before.qty !== after.qty) {
        diffs.push({
          field: `Qty ${before.sku}`,
          before: before.qty,
          after: after.qty,
        });
      }
    }
    if (proposed.totalIdr !== finalPayload.totalIdr) {
      diffs.push({
        field: 'Total PO (IDR)',
        before: proposed.totalIdr,
        after: finalPayload.totalIdr,
      });
    }
    if (proposed.notes !== finalPayload.notes) {
      diffs.push({
        field: 'Catatan PO',
        before: proposed.notes,
        after: finalPayload.notes,
      });
    }
  } else if (
    proposed.actionType === 'PUBLISH_MARKETPLACE_PROMO' &&
    finalPayload.actionType === 'PUBLISH_MARKETPLACE_PROMO'
  ) {
    if (proposed.discountPct !== finalPayload.discountPct) {
      diffs.push({
        field: 'Diskon (%)',
        before: `${proposed.discountPct}%`,
        after: `${finalPayload.discountPct}%`,
      });
    }
    if (proposed.quotaUnits !== finalPayload.quotaUnits) {
      diffs.push({
        field: 'Kuota Promo (pcs)',
        before: proposed.quotaUnits,
        after: finalPayload.quotaUnits,
      });
    }
  } else if (
    proposed.actionType === 'AUTHORIZE_B2B_CREDIT' &&
    finalPayload.actionType === 'AUTHORIZE_B2B_CREDIT'
  ) {
    if (proposed.approvedLimitIdr !== finalPayload.approvedLimitIdr) {
      diffs.push({
        field: 'Limit Kredit (IDR)',
        before: proposed.approvedLimitIdr,
        after: finalPayload.approvedLimitIdr,
      });
    }
    if (proposed.requireDepositPct !== finalPayload.requireDepositPct) {
      diffs.push({
        field: 'Syarat DP (%)',
        before: `${proposed.requireDepositPct}%`,
        after: `${finalPayload.requireDepositPct}%`,
      });
    }
    if (proposed.paymentTermsDays !== finalPayload.paymentTermsDays) {
      diffs.push({
        field: 'Termin (Hari)',
        before: proposed.paymentTermsDays,
        after: finalPayload.paymentTermsDays,
      });
    }
  }

  return diffs;
}

export async function processCheckpointDecision(
  state: WorkspaceState,
  input: {
    runId: string;
    checkpointId: string;
    decision: 'APPROVE' | 'EDIT_AND_APPROVE' | 'REJECT';
    actorName: string;
    actorRole: DemoRole;
    note?: string;
    editedPayload?: Partial<CheckpointPayload>;
  }
): Promise<{
  denied?: { status: number; code: string; message: string };
  run?: AgentRun;
  checkpoint?: HitlCheckpoint;
}> {
  const run = state.runs.find((r) => r.id === input.runId);
  if (!run) {
    throw new AppError(404, 'RUN_NOT_FOUND', `Run ${input.runId} tidak ditemukan.`);
  }

  const checkpoint = run.checkpoints.find((c) => c.id === input.checkpointId);
  if (!checkpoint) {
    throw new AppError(404, 'CHECKPOINT_NOT_FOUND', `Checkpoint ${input.checkpointId} tidak ditemukan.`);
  }

  if (checkpoint.status !== 'PENDING_APPROVAL') {
    throw new AppError(409, 'CHECKPOINT_ALREADY_RESOLVED', 'Checkpoint ini sudah diputuskan sebelumnya.');
  }

  // RBAC Enforcement
  if (input.actorRole === 'auditor_viewer') {
    state.auditLogs.unshift({
      id: `aud-${randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      eventType: 'RBAC_DENIED',
      runId: run.id,
      checkpointId: checkpoint.id,
      actorName: input.actorName,
      actorRole: input.actorRole,
      summary: `Akses ditolak: ${input.actorName} (Auditor Viewer) tidak memiliki izin memutuskan Checkpoint.`,
    });
    return {
      denied: {
        status: 403,
        code: 'RBAC_FORBIDDEN',
        message: 'Peran Auditor (Read-Only) tidak diizinkan menyetujui atau menolak aksi kritis. Ganti ke peran Pemilik atau Manajer Operasional.',
      },
    };
  }

  if (checkpoint.requiredRole === 'owner_approver' && input.actorRole !== 'owner_approver' && input.decision !== 'REJECT') {
    state.auditLogs.unshift({
      id: `aud-${randomUUID().slice(0, 8)}`,
      timestamp: new Date().toISOString(),
      eventType: 'RBAC_DENIED',
      runId: run.id,
      checkpointId: checkpoint.id,
      actorName: input.actorName,
      actorRole: input.actorRole,
      summary: `Eskalasi wajib: Nilai transaksi melebihi batas otoritas Manajer Operasional (> Rp ${state.policy.requireOwnerRoleAboveIdr.toLocaleString('id-ID')}).`,
    });
    return {
      denied: {
        status: 403,
        code: 'RBAC_OWNER_REQUIRED',
        message: `Transaksi ini memerlukan eskalasi ke Pemilik Usaha (Owner Approver) karena melewati batas Rp ${state.policy.requireOwnerRoleAboveIdr.toLocaleString('id-ID')}.`,
      },
    };
  }

  const criticalStep = run.planSteps.find((s) => s.id === checkpoint.subTaskId);
  const now = new Date().toISOString();

  if (input.decision === 'REJECT') {
    const reason = (input.note || '').trim() || 'Ditolak oleh peninjau manusia tanpa perubahan state.';
    checkpoint.status = 'REJECTED';
    checkpoint.decisionBy = input.actorName;
    checkpoint.decisionByRole = input.actorRole;
    checkpoint.decisionNote = reason;
    checkpoint.decidedAt = now;

    if (criticalStep) {
      criticalStep.status = 'rejected';
      criticalStep.completedAt = now;
      criticalStep.durationMs = 12;
      criticalStep.outputSummary = `Ditolak oleh ${input.actorName}: "${reason}". Data keuangan & kanal tidak berubah.`;
    }

    // Mark related draft document void
    const runDocNum = run.planSteps.find(
      (s) => s.toolName === 'generate_po_or_promo_document'
    )?.rawOutput?.docNumber as string | undefined;
    const docMatch = runDocNum
      ? state.documents.find((d) => d.docNumber === runDocNum)
      : undefined;
    if (docMatch && docMatch.status === 'DRAFT') {
      docMatch.status = 'VOID';
    }

    run.status = 'rejected';
    run.updatedAt = now;
    run.completedAt = now;

    state.auditLogs.unshift({
      id: `aud-${randomUUID().slice(0, 8)}`,
      timestamp: now,
      eventType: 'HITL_REJECTED',
      runId: run.id,
      checkpointId: checkpoint.id,
      actorName: input.actorName,
      actorRole: input.actorRole,
      summary: `Checkpoint "${checkpoint.title}" DITOLAK. Alasan: ${reason}`,
      beforeData: checkpoint.proposedPayload,
    });

    return { run, checkpoint };
  }

  // APPROVE or EDIT_AND_APPROVE
  let finalPayload: CheckpointPayload = structuredClone(checkpoint.proposedPayload);

  if (input.decision === 'EDIT_AND_APPROVE' && input.editedPayload) {
    if (finalPayload.actionType === 'CREATE_PURCHASE_ORDER') {
      const editPo = input.editedPayload as Partial<PurchaseOrderActionPayload>;
      const updatedItems = editPo.items
        ? editPo.items.map((item) => ({
            ...item,
            qty: Math.max(0, Math.round(item.qty)),
            subtotalIdr: Math.max(0, Math.round(item.qty)) * item.unitPriceIdr,
          }))
        : finalPayload.items;
      const totalIdr = updatedItems.reduce((sum, i) => sum + i.subtotalIdr, 0);
      finalPayload = {
        ...finalPayload,
        items: updatedItems,
        totalIdr,
        notes: editPo.notes ?? finalPayload.notes,
      };
    } else if (finalPayload.actionType === 'PUBLISH_MARKETPLACE_PROMO') {
      const editPromo = input.editedPayload as Partial<PromoActionPayload>;
      const discountPct = Math.min(45, Math.max(5, Number(editPromo.discountPct ?? finalPayload.discountPct)));
      const quotaUnits = Math.min(200, Math.max(5, Number(editPromo.quotaUnits ?? finalPayload.quotaUnits)));
      const updatedItems = finalPayload.items.map((item) => {
        const promoPriceIdr =
          Math.round((item.originalPriceIdr * (100 - discountPct)) / 100 / 500) * 500;
        const netMarginPct = Number(
          (((promoPriceIdr - item.unitCostIdr) / promoPriceIdr) * 100).toFixed(1)
        );
        return { ...item, discountPct, promoPriceIdr, netMarginPct };
      });
      const avgNetMarginPct = Number(
        (
          updatedItems.reduce((sum, i) => sum + i.netMarginPct, 0) /
          Math.max(1, updatedItems.length)
        ).toFixed(1)
      );
      finalPayload = {
        ...finalPayload,
        discountPct,
        quotaUnits,
        channels: editPromo.channels && editPromo.channels.length > 0 ? editPromo.channels : finalPayload.channels,
        items: updatedItems,
        avgNetMarginPct,
      };
    } else if (finalPayload.actionType === 'AUTHORIZE_B2B_CREDIT') {
      const editCredit = input.editedPayload as Partial<CreditActionPayload>;
      finalPayload = {
        ...finalPayload,
        approvedLimitIdr: Math.max(500000, Number(editCredit.approvedLimitIdr ?? finalPayload.approvedLimitIdr)),
        paymentTermsDays: Math.min(45, Math.max(3, Number(editCredit.paymentTermsDays ?? finalPayload.paymentTermsDays))),
        requireDepositPct: Math.min(100, Math.max(0, Number(editCredit.requireDepositPct ?? finalPayload.requireDepositPct))),
      };
    }
  }

  const diffSummary = computePayloadDiff(checkpoint.proposedPayload, finalPayload);
  const wasEdited = diffSummary.length > 0 || input.decision === 'EDIT_AND_APPROVE';

  // Extract exact draft doc number created by this run
  const runDocNum = run.planSteps.find(
    (s) => s.toolName === 'generate_po_or_promo_document'
  )?.rawOutput?.docNumber as string | undefined;
  const docMatch = runDocNum
    ? state.documents.find((d) => d.docNumber === runDocNum)
    : undefined;

  const execResult = await executeCriticalActionPayload(
    state,
    finalPayload,
    input.actorName,
    input.actorRole,
    wasEdited,
    docMatch?.docNumber
  );

  checkpoint.status = wasEdited ? 'EDITED_AND_APPROVED' : 'APPROVED';
  checkpoint.finalPayload = finalPayload;
  checkpoint.diffSummary = diffSummary;
  checkpoint.decisionBy = input.actorName;
  checkpoint.decisionByRole = input.actorRole;
  checkpoint.decisionNote =
    (input.note || '').trim() ||
    (wasEdited ? 'Disetujui setelah penyesuaian parameter oleh manusia.' : 'Disetujui sesuai rekomendasi agen.');
  checkpoint.decidedAt = now;

  if (criticalStep) {
    criticalStep.status = 'completed';
    criticalStep.completedAt = now;
    criticalStep.durationMs = execResult.webhooks[0]?.latencyMs || 24;
    criticalStep.outputSummary = execResult.summary;
    criticalStep.rawOutput = {
      referenceNumber: execResult.referenceNumber,
      editedByHuman: wasEdited,
      diffCount: diffSummary.length,
      webhooks: execResult.webhooks.map((w) => ({
        id: w.id,
        targetUrl: w.targetUrl,
        statusCode: w.statusCode,
        latencyMs: w.latencyMs,
      })),
    };
  }

  run.status = 'completed';
  run.updatedAt = now;
  run.completedAt = now;

  state.auditLogs.unshift({
    id: `aud-${randomUUID().slice(0, 8)}`,
    timestamp: now,
    eventType: wasEdited ? 'HITL_EDITED_APPROVED' : 'HITL_APPROVED',
    runId: run.id,
    checkpointId: checkpoint.id,
    actorName: input.actorName,
    actorRole: input.actorRole,
    summary: `${execResult.summary}${diffSummary.length > 0 ? ` (${diffSummary.length} parameter direvisi manusia)` : ''}`,
    beforeData: checkpoint.proposedPayload,
    afterData: finalPayload,
    metadata: { diffSummary },
  });

  state.auditLogs.unshift({
    id: `aud-${randomUUID().slice(0, 8)}`,
    timestamp: now,
    eventType: 'WEBHOOK_DISPATCHED',
    runId: run.id,
    checkpointId: checkpoint.id,
    actorName: 'NiagaPilot Webhook Dispatcher',
    actorRole: input.actorRole,
    toolName: 'dispatch_critical_action',
    durationMs: execResult.webhooks[0]?.latencyMs,
    summary: `Webhook ${execResult.webhooks[0]?.eventName} → ${execResult.webhooks[0]?.targetUrl} (HTTP ${execResult.webhooks[0]?.statusCode}).`,
  });

  return { run, checkpoint };
}
