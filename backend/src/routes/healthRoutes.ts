import { Router } from 'express';
import { resolveEffectiveAiMode } from '../config/env.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import type { StateRepository } from '../storage/repository.js';

export function createHealthRouter(repo: StateRepository): Router {
  const router = Router();

  router.get(
    '/health',
    asyncHandler(async (_req, res) => {
      const state = await repo.getState();
      res.json({
        success: true,
        data: {
          status: 'ok',
          service: 'niagapilot-backend',
          storeName: state.storeName,
          storageDriver: repo.driverName,
          persistenceWarning: repo.persistenceWarning || null,
          aiMode: resolveEffectiveAiMode(),
          timestamp: new Date().toISOString(),
        },
      });
    })
  );

  return router;
}
