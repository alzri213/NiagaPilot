import path from 'node:path';
import { env } from '../config/env.js';
import { FileRepository } from './fileRepository.js';
import { MemoryRepository } from './memoryRepository.js';
import type { StateRepository } from './repository.js';
import { UpstashRepository } from './upstashRepository.js';

export function createStateRepository(): StateRepository {
  const driver = env.storageDriver;

  if (driver === 'upstash' || (driver === 'auto' && env.upstashRedisRestUrl && env.upstashRedisRestToken)) {
    return new UpstashRepository(
      env.upstashRedisRestUrl,
      env.upstashRedisRestToken,
      env.upstashStateKey
    );
  }

  if (driver === 'memory') {
    return new MemoryRepository('Running with in-memory repository (data resets on process restart).');
  }

  if (driver === 'auto' && env.isVercel) {
    return new FileRepository(
      path.join('/tmp', 'niagapilot-store.json'),
      'Vercel ephemeral /tmp storage active. Set UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN for multi-instance persistence.'
    );
  }

  return new FileRepository(env.dataFilePath);
}
