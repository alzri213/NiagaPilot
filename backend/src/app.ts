import cors from 'cors';
import express, { type Express } from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAgentRouter } from './routes/agentRoutes.js';
import { createHealthRouter } from './routes/healthRoutes.js';
import { createWebhookRouter } from './routes/webhookRoutes.js';
import { createWorkspaceRouter } from './routes/workspaceRoutes.js';
import { createStateRepository } from './storage/index.js';
import type { StateRepository } from './storage/repository.js';

function isOriginAllowed(origin: string | undefined, allowedList: string[]): boolean {
  if (!origin) return true; // allow curl, health checks, and server-to-server requests
  if (allowedList.includes('*')) return true;

  for (const pattern of allowedList) {
    if (pattern === origin) return true;
    if (pattern.includes('*')) {
      const escaped: string = pattern
        .split('*')
        .map((segment) => segment.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
        .join('.*');
      if (new RegExp(`^${escaped}$`).test(origin)) return true;
    }
  }
  return false;
}

export function createApp(customRepo?: StateRepository): Express {
  const app = express();
  const repo = customRepo ?? createStateRepository();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin, env.corsOrigins)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS NiagaPilot.`));
        }
      },
      credentials: false,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-NiagaPilot-Event'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'NiagaPilot Backend API',
      version: '1.0.0',
      docs: {
        health: '/api/health',
        workspace: '/api/workspace',
        agentRuns: '/api/agent/runs',
        webhooks: '/api/webhooks',
      },
    });
  });

  app.use('/api', createHealthRouter(repo));
  app.use('/api', createWorkspaceRouter(repo));
  app.use('/api', createAgentRouter(repo));
  app.use('/api', createWebhookRouter(repo));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
