import express, { Router } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as uploadController from '../controllers/upload.controller.js';
import { initiateUploadSchema, completeUploadSchema } from '@streamvault/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

export const uploadRouter = Router();

uploadRouter.use('/files', express.static(uploadsDir));

uploadRouter.use(requireAuth);

uploadRouter.post('/local', (req, res, next) => {
  const rawName = String(req.query.filename || 'video.mp4');
  const ext = path.extname(rawName).replace(/[^a-zA-Z0-9.]/g, '') || '.mp4';
  const storedName = `${crypto.randomUUID()}${ext}`;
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
