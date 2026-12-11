import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import type { StateRepository } from '../storage/repository.js';

export function createWebhookRouter(repo: StateRepository): Router {
  const router = Router();

  router.get(
    '/webhooks',
    asyncHandler(async (_req, res) => {
      const state = await repo.getState();
      res.json({
        success: true,
        data: state.webhooks,
      });
    })
  );

  router.post(
    '/webhooks/inbox',
    asyncHandler(async (req, res) => {
      const eventName = String(req.header('X-NiagaPilot-Event') || req.body?.eventName || 'external.test.event');
      const payload = (req.body && typeof req.body === 'object' ? req.body : { raw: req.body }) as Record<string, unknown>;

      const delivery = await repo.updateState((draft) => {
        const entry = {
          id: `wh-${randomUUID().slice(0, 8)}`,
          timestamp: new Date().toISOString(),
          eventName,
          targetUrl: '/api/webhooks/inbox',
          mode: 'builtin_inbox' as const,
          statusCode: 200,
          latencyMs: 5,
          success: true,
          payload,
          responseBody: {
            accepted: true,
            receivedAt: new Date().toISOString(),
          },
        };
        draft.webhooks.unshift(entry);
        return entry;
      });

      res.status(200).json({
        success: true,
        data: delivery,
      });
    })
  );

  return router;
}
