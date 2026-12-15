# StreamVault

A YouTube-style video streaming platform with upload and HLS transcoding pipeline.

## Architecture Overview

```
streamvault/
├── apps/
│   ├── api/       Express + TypeScript API server (port 4000)
│   ├── worker/    BullMQ transcode worker (no HTTP server)
│   └── web/       Vite + React + Tailwind frontend (port 5173)
├── packages/
│   └── shared/    Shared TypeScript types, Zod schemas, constants
├── infra/
│   └── minio/     MinIO configuration (CORS policy)
└── docker-compose.yml   Local infrastructure (MongoDB, Redis, MinIO)
```

### Key Design Decisions

1. **Video bytes never touch the API** — Browser uploads directly to S3 via presigned multipart URLs
2. **Transcoding is async** — API enqueues a BullMQ job; worker processes it (retry + backoff)
3. **View counts are buffered** — Redis INCR + dedup, flushed to MongoDB in batches
4. **Cursor pagination** — `_id`-based cursors instead of skip/offset (O(1) lookups)
5. **Env-driven S3 endpoint** — Same code works with local MinIO and production AWS S3

---

## Prerequisites

- **Node.js** ≥ 18
- **Docker Desktop** (for MongoDB, Redis, MinIO)
- **ffmpeg** (for the worker — install via `winget install Gyan.FFmpeg` on Windows, or `brew install ffmpeg`)

---

## Phase 0: Local Setup

### 1. Start infrastructure

```bash
docker compose up -d
```

This starts:
- **MongoDB** on `localhost:27017` (user: `root`, pass: `password`)
- **Redis** on `localhost:6379`
- **MinIO** on `localhost:9000` (API), `localhost:9001` (Console)
  - Credentials: `minioadmin` / `minioadmin`
  - Bucket `streamvault` is created automatically
  - CORS policy applied (allows PUT/GET/HEAD from `http://localhost:5173`)
  - `ETag` header exposed (required for multipart upload completion)
  - `hls/` and `thumbnails/` prefixes are publicly readable
  - `raw/` prefix is private (presigned URLs only)

### 2. Install dependencies

```bash
npm install
```

### 3. Start all services

```bash
npm run dev
```

This runs api, worker, and web concurrently with colored output.

Or run individually:

```bash
npm run dev:api     # API on :4000
npm run dev:worker  # Worker (no HTTP port)
npm run dev:web     # Vite on :5173
```

### 4. Verify

| Check | Command / URL |
|-------|--------------|
| API health | `curl http://localhost:4000/health` → `{"status":"ok"}` |
| API ready | `curl http://localhost:4000/ready` → `{"status":"ready"}` |
| Web UI | Open `http://localhost:5173` |
| MinIO Console | Open `http://localhost:9001` (minioadmin/minioadmin) |
| Worker | Look for `"Worker ready — listening on queue: transcode"` in console |

---

## Environment Variables

Each app has a `.env.example` — copy to `.env` before starting:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/worker/.env.example apps/worker/.env
```

The web app doesn't need a `.env` for Phase 0 (Vite proxies `/api` to `:4000`).

### Production overrides (`.env`)

| Variable | Local (MinIO) | Production (AWS) |
|----------|--------------|-----------------|
| `S3_ENDPOINT` | `http://localhost:9000` | _(omit for AWS default)_ |
| `S3_FORCE_PATH_STYLE` | `true` | `false` |
| `S3_PUBLIC_URL` | `http://localhost:9000/streamvault` | CloudFront domain |
| `MONGODB_URI` | local Docker | Atlas connection string |
| `REDIS_URL` | `redis://localhost:6379` | Upstash Redis URL |

---

## What was built in Phase 0

### Infrastructure
- [x] `docker-compose.yml` — MongoDB 7, Redis 7, MinIO with auto bucket init
- [x] MinIO CORS policy — PUT/GET/HEAD from `:5173`, ETag exposed
- [x] `infra/minio/cors.json` — CORS config mounted into minio-init container

### Shared Package (`packages/shared`)
- [x] `types.ts` — `IVideo`, `IUser`, `TranscodeJobData`, `PaginatedResponse`, etc.
- [x] `schemas.ts` — Zod schemas for all request inputs
- [x] `constants.ts` — S3 prefixes, HLS config, queue names, Redis key patterns

### API (`apps/api`)
- [x] `src/index.ts` — Express app with helmet, cors, rate-limit, cookie-parser
- [x] `GET /health` — Liveness probe (always 200 if process is up)
- [x] `GET /ready` — Readiness probe (checks MongoDB + Redis state)
- [x] `config/env.ts` — Zod env validation (fail-fast on startup)
- [x] `config/db.ts` — Mongoose connection
- [x] `config/redis.ts` — ioredis client (BullMQ-compatible)
- [x] `config/s3.ts` — S3Client (env-driven endpoint, MinIO ↔ AWS)
- [x] `config/queue.ts` — BullMQ transcode queue producer
- [x] `middleware/error.ts` — Central error handler (`{ error: { code, message } }`)
- [x] `middleware/validate.ts` — Zod validation middleware
- [x] `middleware/auth.ts` — JWT Bearer token auth (required + optional)
- [x] `models/User.ts` — Mongoose User with bcrypt, indexed email/username
- [x] `models/Video.ts` — Mongoose Video with full index coverage
- [x] `services/auth.service.ts` — Register, login, token refresh (rotation)
- [x] `services/video.service.ts` — CRUD + cursor-paginated listing + search
- [x] `services/upload.service.ts` — Presigned multipart upload initiate/complete/abort
- [x] `services/view.service.ts` — Redis-buffered view counting + batch flush
- [x] `utils/cursor.ts` — Cursor-based pagination helpers
- [x] `utils/errors.ts` — AppError hierarchy (NotFound, Unauthorized, etc.)
- [x] Routes: `/api/auth`, `/api/videos`, `/api/uploads`

### Worker (`apps/worker`)
- [x] `src/index.ts` — Boot sequence + graceful shutdown (SIGTERM/SIGINT)
- [x] `config/redis.ts` — BullMQ-compatible Redis client
- [x] `config/db.ts` — Mongoose connection + disconnect
- [x] `config/env.ts` — Zod env validation
- [x] `workers/transcode.worker.ts` — BullMQ Worker on "transcode" queue (Phase 0: skeleton)

### Web (`apps/web`)
- [x] Vite + React 18 + TypeScript + Tailwind CSS
- [x] React Router v6 with all routes pre-defined
- [x] Layout with sticky header, search bar, nav
- [x] Pages: Home, Watch, Upload, Login, Register, Channel, Search, 404
- [x] All placeholder pages with skeleton UI
- [x] Vite proxy: `/api` → `http://localhost:4000`

---

## Phases Roadmap

| Phase | Description |
|-------|-------------|
| **0** ✅ | Scaffold + local infrastructure |
| **1** | Auth flows (register/login), video listing API connected to UI |
| **2** | Upload pipeline (multipart presigned), FFmpeg transcode worker |
| **3** | HLS player (hls.js), watch page, view counting |
| **4** | Search, channel pages, subscriptions |
| **5** | Production config (AWS S3, CloudFront, Atlas, Upstash), Dockerfiles |
