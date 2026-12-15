

import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

const hasRedisUrl = Boolean(env.REDIS_URL && env.REDIS_URL.trim().length > 0);

export const redis = new Redis.default(hasRedisUrl ? env.REDIS_URL : 'redis://127.0.0.1:6379', {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  lazyConnect: !hasRedisUrl,
  retryStrategy: hasRedisUrl ? undefined : () => null,
});

let hasLoggedOffline = false;
redis.on('connect', () => {
  hasLoggedOffline = false;
  logger.info('✅ Redis connected');
});

redis.on('error', (err: Error & { code?: string }) => {
  if (!hasLoggedOffline) {
    hasLoggedOffline = true;
    const reason = err.message || err.code || 'ECONNREFUSED';
    logger.warn(`⚠️ Redis unavailable (${reason}) at ${env.REDIS_URL} — running without Redis cache/queues`);
  }
});

