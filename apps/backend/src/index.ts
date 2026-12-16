


import './config/env.js';

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';

import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { redis } from './config/redis.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/error.js';

import { authRouter } from './routes/auth.routes.js';
import { videoRouter } from './routes/video.routes.js';
import { uploadRouter } from './routes/upload.routes.js';
import { subscriptionRouter } from './routes/subscription.routes.js';

const app = express();

app.set('trust proxy', 1);

const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const STREAMFLOW_VERCEL_ORIGIN = /^https:\/\/(stream-?flow|nishant-streamflow)(-[a-z0-9-]+)?\.vercel\.app$/i;

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);


app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(normalized) ||
        STREAMFLOW_VERCEL_ORIGIN.test(normalized)
      ) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }),
);



app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' } },
  }),
);


app.use(express.json({ limit: '1mb' })); 
app.use(cookieParser());

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    logger.info(
      {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Date.now() - start,
      },
      'HTTP request',
    );
  });
  next();
});





app.get('/', (_req, res) => {
  res.json({ name: 'StreamFlow API', status: 'ok', health: '/health' });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), service: 'api' });
});

app.get('/ready', async (_req, res) => {
  const mongoState = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const mongoose = await import('mongoose');
  const dbState = mongoState[mongoose.default.connection.readyState] ?? 'unknown';
  const redisState = redis.status;

  const ready = dbState === 'connected' && redisState === 'ready';
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ready' : 'not_ready',
    db: dbState,
    redis: redisState,
  });
});


app.use('/api/auth', authRouter);
app.use('/api/videos', videoRouter);
app.use('/api/uploads', uploadRouter);
app.use('/api/subscriptions', subscriptionRouter);


app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});


app.use(errorHandler);


async function start() {
  app.listen(env.PORT, () => {
    logger.info(`🚀 API server listening on http://localhost:${env.PORT}`);
  });

  await connectDB();
}

process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'Unhandled promise rejection');
});

start().catch((err) => {
  logger.error({ err }, 'Fatal startup error');
  process.exit(1);
});
