import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { buildCashflowSnapshot } from '../agent/tools.js';
import { resolveEffectiveAiMode } from '../config/env.js';
import { computeSkuDerivedFields, createSeedState } from '../data/seedData.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import type { StateRepository } from '../storage/repository.js';
import type { DemoRole } from '../types/domain.js';

const policyUpdateSchema = z.object({
  autoApprovePoMaxIdr: z.number().min(0).max(50_000_000),
  maxAutoPromoDiscountPct: z.number().min(0).max(50),
  minCashBufferIdr: z.number().min(0).max(100_000_000),
  requireHumanForB2BCredit: z.boolean(),
  requireOwnerRoleAboveIdr: z.number().min(0).max(100_000_000),
  externalWebhookUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || val.startsWith('https://') || val.startsWith('http://'),
      'URL webhook eksternal harus diawali http:// atau https://'
    ),
  actorName: z.string().min(1).optional(),
  actorRole: z.enum(['owner_approver', 'ops_manager', 'auditor_viewer']).optional(),
});

const spikeSchema = z.object({
  channel: z.enum(['Shopee', 'Tokopedia', 'POS Kasir']).default('Shopee'),
  intensity: z.enum(['normal', 'flash_sale']).default('flash_sale'),
  actorName: z.string().optional(),
  actorRole: z.enum(['owner_approver', 'ops_manager', 'auditor_viewer']).optional(),
});

function buildWorkspaceResponse(state: Awaited<ReturnType<StateRepository['getState']>>, repo: StateRepository) {
  const pendingPoCommitment = state.runs
    .filter((r) => r.status === 'awaiting_approval')
    .flatMap((r) => r.checkpoints)
    .filter((c) => c.status === 'PENDING_APPROVAL' && c.proposedPayload.actionType === 'CREATE_PURCHASE_ORDER')
    .reduce((sum, c) => sum + (c.proposedPayload.actionType === 'CREATE_PURCHASE_ORDER' ? c.proposedPayload.totalIdr : 0), 0);

  const cashSnapshot = buildCashflowSnapshot(state, pendingPoCommitment);
  const criticalSkusCount = state.inventory.filter((s) => s.healthStatus === 'CRITICAL').length;
  const lowSkusCount = state.inventory.filter((s) => s.healthStatus === 'LOW').length;
  const slowMovingCount = state.inventory.filter((s) => s.healthStatus === 'SLOW_MOVING').length;
  const pendingCheckpointsCount = state.runs
    .flatMap((r) => r.checkpoints)
    .filter((c) => c.status === 'PENDING_APPROVAL').length;

  return {
    state,
    summary: {
      ...cashSnapshot,
      criticalSkusCount,
      lowSkusCount,
      slowMovingCount,
      pendingCheckpointsCount,
      totalAuditEvents: state.auditLogs.length,
      totalWebhooksDispatched: state.webhooks.length,
      aiMode: resolveEffectiveAiMode(),
      storageDriver: repo.driverName,
      persistenceWarning: repo.persistenceWarning || null,
    },
  };
}

export function createWorkspaceRouter(repo: StateRepository): Router {
  const router = Router();

  router.get(
    '/workspace',
    asyncHandler(async (_req, res) => {
      const state = await repo.getState();
      state.inventory = state.inventory.map(computeSkuDerivedFields);
      res.json({
        success: true,
        data: buildWorkspaceResponse(state, repo),
      });
    })
  );

  router.put(
    '/workspace/policy',
    asyncHandler(async (req, res) => {
      const parsed = policyUpdateSchema.parse(req.body);
      const actorRole: DemoRole = parsed.actorRole || 'owner_approver';
      const actorName = parsed.actorName || 'Raka Pratama';

      if (actorRole !== 'owner_approver') {
        await repo.updateState((draft) => {
          draft.auditLogs.unshift({
            id: `aud-${randomUUID().slice(0, 8)}`,
            timestamp: new Date().toISOString(),
            eventType: 'RBAC_DENIED',
            actorName,
            actorRole,
            summary: `Gagal ubah kebijakan HITL: ${actorName} (${actorRole}) tidak memiliki otoritas Owner.`,
          });
        });
        throw new AppError(
          403,
          'RBAC_OWNER_ONLY',
          'Hanya peran Pemilik Usaha (owner_approver) yang dapat mengubah batas kebijakan HITL.'
        );
      }

      const updatedState = await repo.updateState((draft) => {
        const before = structuredClone(draft.policy);
        draft.policy = {
          autoApprovePoMaxIdr: parsed.autoApprovePoMaxIdr,
          maxAutoPromoDiscountPct: parsed.maxAutoPromoDiscountPct,
          minCashBufferIdr: parsed.minCashBufferIdr,
          requireHumanForB2BCredit: parsed.requireHumanForB2BCredit,
          requireOwnerRoleAboveIdr: parsed.requireOwnerRoleAboveIdr,
          externalWebhookUrl: parsed.externalWebhookUrl,
        };
        draft.auditLogs.unshift({
          id: `aud-${randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          eventType: 'POLICY_UPDATED',
          actorName,
          actorRole,
          summary: `Kebijakan HITL diperbarui (Auto-PO maks Rp ${parsed.autoApprovePoMaxIdr.toLocaleString('id-ID')}, Safety Buffer Rp ${parsed.minCashBufferIdr.toLocaleString('id-ID')}).`,
          beforeData: before,
          afterData: draft.policy,
        });
        return draft;
      });

      res.json({
        success: true,
        data: buildWorkspaceResponse(updatedState, repo),
      });
    })
  );

  router.post(
    '/workspace/simulate-spike',
    asyncHandler(async (req, res) => {
      const parsed = spikeSchema.parse(req.body ?? {});
      const updated = await repo.updateState((draft) => {
        const spikeConfigs = [
          { sku: 'KOPI-GAYO-250', qty: parsed.intensity === 'flash_sale' ? 5 : 2 },
          { sku: 'ROBUSTA-LPG-250', qty: parsed.intensity === 'flash_sale' ? 9 : 4 },
          { sku: 'POUCH-MATTE-250', qty: parsed.intensity === 'flash_sale' ? 14 : 6 },
        ];

        let totalRevenue = 0;
        const affected: string[] = [];

        for (const cfg of spikeConfigs) {
          const item = draft.inventory.find((s) => s.sku === cfg.sku);
          if (!item) continue;
          const sold = Math.min(item.stock, cfg.qty);
          if (sold <= 0) continue;

          item.stock -= sold;
          item.dailyVelocity = Number((item.dailyVelocity + 0.8).toFixed(1));
          const rev = sold * item.sellingPriceIdr;
          totalRevenue += rev;
          affected.push(`${item.sku} (-${sold} pcs)`);

          draft.channelOrders.unshift({
            id: `ord-${randomUUID().slice(0, 6)}`,
            orderNumber: `${parsed.channel.slice(0, 3).toUpperCase()}-SPIKE-${Math.floor(1000 + Math.random() * 9000)}`,
            channel: parsed.channel,
            sku: item.sku,
            productName: item.name,
            qty: sold,
            totalIdr: rev,
            createdAt: new Date().toISOString(),
          });
        }

        draft.inventory = draft.inventory.map(computeSkuDerivedFields);
        draft.cashflow.operatingCashIdr += totalRevenue;
        draft.auditLogs.unshift({
          id: `aud-${randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          eventType: 'CHANNEL_SPIKE_SIMULATED',
          actorName: parsed.actorName || 'Omnichannel Simulator',
          actorRole: parsed.actorRole || 'ops_manager',
          summary: `Lonjakan pesanan ${parsed.channel}: ${affected.join(', ')} (+Rp ${totalRevenue.toLocaleString('id-ID')} masuk kas).`,
        });

        return draft;
      });

      res.json({
        success: true,
        data: buildWorkspaceResponse(updated, repo),
      });
    })
  );

  router.post(
    '/system/reset',
    asyncHandler(async (_req, res) => {
      const fresh = createSeedState();
      await repo.saveState(fresh);
      res.json({
        success: true,
        data: buildWorkspaceResponse(fresh, repo),
      });
    })
  );

  router.get(
    '/workspace/audit-export',
    asyncHandler(async (req, res) => {
      const format = String(req.query.format || 'json').toLowerCase();
      const state = await repo.getState();

      if (format === 'csv') {
        const escapeCsv = (val: unknown) =>
          `"${String(val ?? '').replace(/"/g, '""')}"`;
        const header = [
          'id',
          'timestamp',
          'eventType',
          'actorName',
          'actorRole',
          'toolName',
          'durationMs',
          'summary',
        ].join(',');
        const rows = state.auditLogs.map((log) =>
          [
            escapeCsv(log.id),
            escapeCsv(log.timestamp),
            escapeCsv(log.eventType),
            escapeCsv(log.actorName),
            escapeCsv(log.actorRole),
            escapeCsv(log.toolName || ''),
            escapeCsv(log.durationMs ?? ''),
            escapeCsv(log.summary),
          ].join(',')
        );
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="niagapilot-audit-log.csv"');
        res.send([header, ...rows].join('\n'));
        return;
      }

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="niagapilot-audit-log.json"');
      res.send(JSON.stringify({ storeName: state.storeName, exportedAt: new Date().toISOString(), auditLogs: state.auditLogs }, null, 2));
    })
  );

  return router;
}
