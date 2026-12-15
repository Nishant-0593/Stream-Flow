

import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

export const redis = new Redis.default(env.REDIS_URL, {
  maxRetriesPerRequest: null, 
  enableReadyCheck: false,
  lazyConnect: false,
});

let isConnected = false;
let hasLoggedOffline = false;
redis.on('connect', () => {
  isConnected = true;
  hasLoggedOffline = false;
  logger.info('✅ Worker connected to Redis');
});
redis.on('ready', () => logger.info('✅ Redis ready'));

redis.on('error', (err: Error & { code?: string }) => {
  if (!hasLoggedOffline) {
    hasLoggedOffline = true;
    const reason = err.message || err.code || 'ECONNREFUSED';
    logger.warn(`⚠️ Worker Redis unavailable (${reason}) at ${env.REDIS_URL} — waiting for Redis...`);
  }
});
redis.on('close', () => {
  if (isConnected) {
    isConnected = false;
    logger.warn('Redis connection closed');
  }
});
