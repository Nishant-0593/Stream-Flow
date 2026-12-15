import type { Request, Response } from 'express';
import * as likeService from '../services/like.service.js';

export async function like(req: Request, res: Response) {
  const result = await likeService.toggleLike(req.params.id, req.userId!, 1);
  res.json(result);
}

export async function dislike(req: Request, res: Response) {
  const result = await likeService.toggleLike(req.params.id, req.userId!, -1);
  res.json(result);
}

export async function getLikeStatus(req: Request, res: Response) {
  const result = await likeService.getLikeStatus(req.params.id, req.userId);
  res.json(result);
}
