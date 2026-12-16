

import type { Request, Response } from 'express';
import { VideoStatus } from '@streamvault/shared';
import * as viewService from '../services/view.service.js';
import * as videoService from '../services/video.service.js';
import type { CursorPaginationInput, UpdateVideoInput, SearchInput } from '@streamvault/shared';


export async function createVideo(req: Request, res: Response) {
  const video = await videoService.createVideo(req.userId!, req.body);
  res.status(201).json({ video });
}

export async function listVideos(req: Request, res: Response) {
  const { cursor, limit } = req.query as unknown as CursorPaginationInput;
  const result = await videoService.listVideos(cursor, limit);
  res.json(result);
}


export async function searchVideos(req: Request, res: Response) {
  const { q, cursor, limit } = req.query as unknown as SearchInput;
  const result = await videoService.searchVideos(q, cursor, limit);
  res.json(result);
}


export async function getVideo(req: Request, res: Response) {
  const video = await videoService.getVideoById(req.params.id);
  
  if (video.status !== VideoStatus.READY && video.userId !== req.userId) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Video not found' } });
    return;
  }
  res.json({ video });
}


export async function updateVideo(req: Request, res: Response) {
  const input = req.body as UpdateVideoInput;
  const video = await videoService.updateVideo(req.params.id, req.userId!, input);
  res.json({ video });
}


export async function deleteVideo(req: Request, res: Response) {
  await videoService.deleteVideo(req.params.id, req.userId!);
  res.status(204).send();
}


export async function listChannelVideos(req: Request, res: Response) {
  const { cursor, limit } = req.query as unknown as CursorPaginationInput;
  
  const { getUserByUsername } = await import('../services/auth.service.js');
  const user = await getUserByUsername(req.params.username);
  if (!user) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Channel not found' } });
    return;
  }
  const [result, stats] = await Promise.all([
    videoService.listVideosByUser(user._id.toString(), cursor, limit),
    videoService.getChannelStats(user._id.toString()),
  ]);
  res.json({ channel: user, stats, ...result });
}


export async function listMyVideos(req: Request, res: Response) {
  const { cursor, limit } = req.query as unknown as CursorPaginationInput;
  const result = await videoService.listVideosByUser(
    req.userId!,
    cursor,
    limit,
    true, 
  );
  res.json(result);
}


export async function recordView(req: Request, res: Response) {
  const rawViewerHeader = req.headers['x-viewer-id'];
  const visitorId =
    typeof rawViewerHeader === 'string'
      ? rawViewerHeader.trim().slice(0, 128)
      : '';

  const viewerKey = req.userId
    ? `user:${req.userId}`
    : visitorId
      ? `visitor:${visitorId}`
      : `ip:${req.ip || 'unknown'}`;

  const counted = await viewService.recordView(req.params.id, viewerKey);
  res.json({ counted });
}
