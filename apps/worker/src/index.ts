

import './config/env.js';

import { connectDB, disconnectDB } from './config/db.js';
import { redis } from './config/redis.js';
import { createTranscodeWorker } from './workers/transcode.worker.js';
import { logger } from './utils/logger.js';

async function main() {
  logger.info('🔧 StreamVault Worker starting...');

  
  await connectDB();

  
  
  await new Promise<void>((resolve) => {
    if (redis.status === 'ready') return resolve();
    redis.once('ready', resolve);
  });

  
  const transcodeWorker = createTranscodeWorker();

  logger.info(
    `🚀 Worker ready — listening on queue: "transcode" (concurrency: ${process.env.WORKER_CONCURRENCY ?? 2})`,
  );

  
  async function shutdown(signal: string) {
    logger.info({ signal }, 'Shutdown signal received — draining jobs...');

    
    await transcodeWorker.close();
    logger.info('Worker drained');

    
    await disconnectDB();
    await redis.quit();
    logger.info('Connections closed. Worker exited cleanly.');
    process.exit(0);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  
  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled promise rejection in worker');
  });
}

main().catch((err: Error) => {
  logger.error(`Fatal error in worker startup: ${err.message}`);
  process.exit(1);
});
