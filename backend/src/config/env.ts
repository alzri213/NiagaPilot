import 'dotenv/config';
import path from 'node:path';

export type StorageDriver = 'auto' | 'file' | 'memory' | 'upstash';
export type AiProviderMode = 'auto' | 'gemini' | 'openai' | 'deterministic';

function parseCorsOrigins(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isVercel: Boolean(process.env.VERCEL),
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGINS),
  storageDriver: (process.env.STORAGE_DRIVER || 'auto') as StorageDriver,
  dataFilePath: process.env.DATA_FILE_PATH
    ? path.resolve(process.cwd(), process.env.DATA_FILE_PATH)
    : path.resolve(process.cwd(), 'data', 'store.json'),
  upstashRedisRestUrl: (process.env.UPSTASH_REDIS_REST_URL || '').trim(),
  upstashRedisRestToken: (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim(),
  upstashStateKey: (process.env.UPSTASH_STATE_KEY || 'niagapilot:workspace:v1').trim(),
  aiProvider: (process.env.AI_PROVIDER || 'auto') as AiProviderMode,
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
  openaiApiKey: (process.env.OPENAI_API_KEY || '').trim(),
  openaiBaseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/$/, ''),
  openaiModel: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
  defaultExternalWebhookUrl: (process.env.DEFAULT_EXTERNAL_WEBHOOK_URL || '').trim(),
};

export function resolveEffectiveAiMode(): 'gemini' | 'openai' | 'deterministic' {
  if (env.aiProvider === 'deterministic') return 'deterministic';
  if (env.aiProvider === 'gemini' && env.geminiApiKey) return 'gemini';
  if (env.aiProvider === 'openai' && env.openaiApiKey) return 'openai';
  if (env.aiProvider === 'auto') {
    if (env.geminiApiKey) return 'gemini';
    if (env.openaiApiKey) return 'openai';
  }
  return 'deterministic';
}
