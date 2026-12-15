

import type { Request, Response } from 'express';
import * as uploadService from '../services/upload.service.js';
import type { InitiateUploadInput, CompleteUploadInput } from '@streamvault/shared';


export async function initiateUpload(req: Request, res: Response) {
  const input = req.body as InitiateUploadInput;
  const result = await uploadService.initiateUpload(req.userId!, input);
  res.status(201).json(result);
}


export async function completeUpload(req: Request, res: Response) {
  const input = req.body as CompleteUploadInput;
  const video = await uploadService.completeUpload(req.params.videoId, req.userId!, input);
  res.json({ video });
}


export async function abortUpload(req: Request, res: Response) {
  const { uploadId, key } = req.body as { uploadId: string; key: string };
  await uploadService.abortUpload(req.params.videoId, req.userId!, uploadId, key);
  res.status(204).send();
}


export async function listParts(req: Request, res: Response) {
  const { videoId } = req.params;
  const parts = await uploadService.listParts(videoId, req.userId!);
  res.json({ parts });
}
