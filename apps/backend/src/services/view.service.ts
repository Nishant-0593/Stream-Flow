

import { redis } from '../config/redis.js';
import { REDIS_KEYS } from '@streamvault/shared';
import { Video } from '../models/Video.js';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';


export async function recordView(
  videoId: string,
  viewerId: string,
): Promise<boolean> {
  
  const exists = await Video.exists({ _id: videoId });
  if (!exists) throw new NotFoundError('Video');

  if (redis.status !== 'ready') {
    await Video.findByIdAndUpdate(videoId, { $inc: { viewCount: 1 } });
    return true;
  }

  const dedupKey = REDIS_KEYS.VIEW_DEDUP(videoId);
  const countKey = REDIS_KEYS.VIEW_COUNT(videoId);

  
  const isNew = await redis.sadd(dedupKey, viewerId);

  if (isNew === 0) {
    
    return false;
  }

  
  const ttl = await redis.ttl(dedupKey);
  if (ttl === -1) {
    await redis.expire(dedupKey, REDIS_KEYS.VIEW_DEDUP_TTL);
  }

  
  await redis.incr(countKey);

  return true;
}


export async function flushViewCounts(): Promise<number> {
  let flushed = 0;
  let cursor = '0';

  do {
    
    const [nextCursor, keys] = await redis.scan(
      cursor,
      'MATCH',
      `${REDIS_KEYS.VIEW_COUNT_PREFIX}*`,
      'COUNT',
      100,
    );
    cursor = nextCursor;

    for (const key of keys) {
      
      const countStr = await redis.getdel(key);
      if (!countStr) continue;

      const count = parseInt(countStr, 10);
      if (count <= 0) continue;

      
      const videoId = key.replace(REDIS_KEYS.VIEW_COUNT_PREFIX, '');

      
      await Video.findByIdAndUpdate(videoId, { $inc: { viewCount: count } });
      flushed += count;
    }
  } while (cursor !== '0');

  if (flushed > 0) {
    logger.info({ flushed }, 'View counts flushed to MongoDB');
  }

  return flushed;
}
