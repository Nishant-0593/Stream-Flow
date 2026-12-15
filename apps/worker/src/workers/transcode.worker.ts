

import { Worker, type Job } from 'bullmq';
import { QUEUES, type TranscodeJobData } from '@streamvault/shared';
import { redis } from '../config/redis.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';


async function processTranscode(job: Job<TranscodeJobData>): Promise<void> {
  const { videoId, rawKey } = job.data;

  logger.info(
    { jobId: job.id, videoId, rawKey, attempt: job.attemptsMade + 1 },
    '🎬 Transcode job started (Phase 0: skeleton — full pipeline in Phase 2)',
  );

  
  await job.updateProgress(0);

  
  logger.info({ jobId: job.id, videoId }, '✅ Transcode job acknowledged (skeleton)');
}

export function createTranscodeWorker(): Worker<TranscodeJobData> {
  const worker = new Worker<TranscodeJobData>(
    QUEUES.TRANSCODE,
    processTranscode,
    {
      connection: redis,
      concurrency: env.WORKER_CONCURRENCY,
      
      
    },
  );

  worker.on('active', (job) => {
    logger.info({ jobId: job.id, videoId: job.data.videoId }, '▶️  Job active');
  });

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id, videoId: job.data.videoId }, '✅ Job completed');
  });

  worker.on('failed', (job, err) => {
    logger.error(
      { jobId: job?.id, videoId: job?.data?.videoId, err, attempt: job?.attemptsMade },
      '❌ Job failed',
    );
  });

  worker.on('progress', (job, progress) => {
    logger.debug({ jobId: job.id, progress }, 'Job progress');
  });

  worker.on('error', (err) => {
    logger.error({ err }, 'Worker error');
  });

  return worker;
}
