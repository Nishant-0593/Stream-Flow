FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/backend/package.json apps/backend/
COPY apps/web/package.json apps/web/
COPY apps/worker/package.json apps/worker/

RUN rm -f package-lock.json && npm install --include=dev

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/worker apps/worker

RUN npm run build:shared && npm run build:worker

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache ffmpeg

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/backend/package.json apps/backend/
COPY apps/web/package.json apps/web/
COPY apps/worker/package.json apps/worker/

RUN rm -f package-lock.json && npm install --omit=dev

COPY --from=builder /app/packages/shared/dist packages/shared/dist
COPY --from=builder /app/apps/worker/dist apps/worker/dist

CMD ["node", "apps/worker/dist/index.js"]
