import { Router } from 'express';
import { z } from 'zod';
import { createAndExecuteAgentRun, processCheckpointDecision } from '../agent/orchestrator.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import type { StateRepository } from '../storage/repository.js';

const createRunSchema = z.object({
  prompt: z.string().trim().min(4, 'Instruksi misi minimal 4 karakter').max(600),
  presetId: z.string().trim().optional(),
  actorName: z.string().trim().min(1).default('Raka Pratama'),
  actorRole: z.enum(['owner_approver', 'ops_manager', 'auditor_viewer']).default('owner_approver'),
});

const decisionSchema = z.object({
  decision: z.enum(['APPROVE', 'EDIT_AND_APPROVE', 'REJECT']),
  actorName: z.string().trim().min(1).default('Raka Pratama'),
  actorRole: z.enum(['owner_approver', 'ops_manager', 'auditor_viewer']).default('owner_approver'),
  note: z.string().trim().max(400).optional(),
  editedPayload: z.record(z.unknown()).optional(),
});

export function createAgentRouter(repo: StateRepository): Router {
  const router = Router();

  router.get(
    '/agent/runs',
    asyncHandler(async (_req, res) => {
      const state = await repo.getState();
      res.json({
        success: true,
        data: state.runs,
      });
    })
  );

  router.get(
    '/agent/runs/:runId',
    asyncHandler(async (req, res) => {
      const state = await repo.getState();
      const run = state.runs.find((r) => r.id === req.params.runId);
      if (!run) {
        throw new AppError(404, 'RUN_NOT_FOUND', `Run ${req.params.runId} tidak ditemukan.`);
      }
      res.json({
        success: true,
        data: run,
      });
    })
  );

  router.post(
    '/agent/runs',
    asyncHandler(async (req, res) => {
      const parsed = createRunSchema.parse(req.body);
      if (parsed.actorRole === 'auditor_viewer') {
        throw new AppError(
          403,
          'RBAC_READONLY',
          'Peran Auditor (Read-Only) tidak dapat memicu misi baru. Pilih Pemilik Usaha atau Manajer Operasional.'
        );
      }

      const run = await repo.updateState(async (draft) =>
        createAndExecuteAgentRun(draft, {
          prompt: parsed.prompt,
          presetId: parsed.presetId,
          actorName: parsed.actorName,
          actorRole: parsed.actorRole,
        })
      );

      res.status(201).json({
        success: true,
        data: run,
      });
    })
  );

  router.post(
    '/agent/runs/:runId/checkpoints/:checkpointId/decision',
    asyncHandler(async (req, res) => {
      const parsed = decisionSchema.parse(req.body);

      const outcome = await repo.updateState(async (draft) =>
        processCheckpointDecision(draft, {
          runId: String(req.params.runId),
          checkpointId: String(req.params.checkpointId),
          decision: parsed.decision,
          actorName: parsed.actorName,
          actorRole: parsed.actorRole,
          note: parsed.note,
          editedPayload: parsed.editedPayload as never,
        })
      );

      if (outcome.denied) {
        throw new AppError(outcome.denied.status, outcome.denied.code, outcome.denied.message);
      }

      res.json({
        success: true,
        data: {
          run: outcome.run,
          checkpoint: outcome.checkpoint,
        },
      });
    })
  );

  return router;
}
