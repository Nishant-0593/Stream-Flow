import express, { Router } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as uploadController from '../controllers/upload.controller.js';
import { initiateUploadSchema, completeUploadSchema } from '@streamvault/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const MIME_BY_EXT: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function resolveContentType(filename: string, headerType?: string): string {
  if (headerType && headerType !== 'application/octet-stream') {
    return headerType.split(';')[0].trim();
  }
  const ext = path.extname(filename).toLowerCase();
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

function getUploadsBucket() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return null;
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'uploads',
  });
}

export const uploadRouter = Router();

// Serve files committed/present on local disk first
uploadRouter.use('/files', express.static(uploadsDir));

// Fallback to MongoDB GridFS for persistent uploads across Render restarts/redeploys
uploadRouter.get(
  '/files/:filename',
  asyncHandler(async (req, res) => {
    const filename = path.basename(req.params.filename || '');
    const bucket = getUploadsBucket();
    if (!bucket || !filename) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found' } });
      return;
    }

    const files = await bucket.find({ filename }).limit(1).toArray();
    const file = files[0];
    if (!file) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found' } });
      return;
    }

    const contentType = resolveContentType(
      filename,
      (file.metadata as { contentType?: string } | undefined)?.contentType,
    );
    const totalLength = file.length;

    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

    const rangeHeader = req.headers.range;
    if (rangeHeader && totalLength > 0) {
      const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const requestedEnd = match[2] ? parseInt(match[2], 10) : totalLength - 1;
        const end = Math.min(requestedEnd, totalLength - 1);

        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= totalLength) {
          res.status(416).setHeader('Content-Range', `bytes */${totalLength}`).end();
          return;
        }

        const chunkSize = end - start + 1;
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${totalLength}`);
        res.setHeader('Content-Length', String(chunkSize));

        if (req.method === 'HEAD') {
          res.end();
          return;
        }

        // GridFS openDownloadStream `end` option is exclusive
        const downloadStream = bucket.openDownloadStream(file._id, {
          start,
          end: end + 1,
        });
        downloadStream.on('error', () => {
          if (!res.headersSent) res.status(500).end();
          else res.destroy();
        });
        req.on('close', () => downloadStream.destroy());
        downloadStream.pipe(res);
        return;
      }
    }

    res.status(200);
    res.setHeader('Content-Length', String(totalLength));

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const downloadStream = bucket.openDownloadStream(file._id);
    downloadStream.on('error', () => {
      if (!res.headersSent) res.status(500).end();
      else res.destroy();
    });
    req.on('close', () => downloadStream.destroy());
    downloadStream.pipe(res);
  }),
);

uploadRouter.use(requireAuth);

uploadRouter.post('/local', (req, res, next) => {
  const rawName = String(req.query.filename || 'video.mp4');
  const ext = path.extname(rawName).replace(/[^a-zA-Z0-9.]/g, '') || '.mp4';
  const storedName = `${crypto.randomUUID()}${ext}`;
  const contentType = resolveContentType(storedName, req.headers['content-type']);

  const bucket = getUploadsBucket();
  if (bucket) {
    const uploadStream = bucket.openUploadStream(storedName, {
      metadata: { contentType },
    });

    let completed = false;
    req.pipe(uploadStream);

    uploadStream.on('finish', () => {
      completed = true;
      res.status(201).json({
        videoUrl: `/api/uploads/files/${storedName}`,
        fileName: storedName,
      });
    });

    uploadStream.on('error', (err) => {
      if (!completed) next(err);
    });

    req.on('error', (err) => {
      uploadStream.destroy();
      if (!completed) next(err);
    });
    return;
  }

  const filePath = path.join(uploadsDir, storedName);
  const writeStream = fs.createWriteStream(filePath);
  req.pipe(writeStream);

  writeStream.on('finish', () => {
    res.status(201).json({
      videoUrl: `/api/uploads/files/${storedName}`,
      fileName: storedName,
    });
  });

  writeStream.on('error', (err) => {
    fs.unlink(filePath, () => {});
    next(err);
  });

  req.on('error', (err) => {
    writeStream.destroy();
    fs.unlink(filePath, () => {});
    next(err);
  });
});

uploadRouter.post('/initiate', validate(initiateUploadSchema), asyncHandler(uploadController.initiateUpload));
uploadRouter.post('/:videoId/complete', validate(completeUploadSchema), asyncHandler(uploadController.completeUpload));
uploadRouter.get('/:videoId/parts', asyncHandler(uploadController.listParts));
