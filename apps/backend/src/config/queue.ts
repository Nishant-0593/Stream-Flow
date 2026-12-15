

import { Queue } from 'bullmq';
import { QUEUES } from '@streamvault/shared';
import { redis } from './redis.js';


export const transcodeQueue = new Queue(QUEUES.TRANSCODE, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000, 
    },
    removeOnComplete: { count: 100 }, 
    removeOnFail: { count: 200 },     
  },
});

transcodeQueue.on('error', () => {});
