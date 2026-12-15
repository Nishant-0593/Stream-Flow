import type { Request, Response } from 'express';
import * as commentService from '../services/comment.service.js';

export async function getComments(req: Request, res: Response) {
  const comments = await commentService.getComments(req.params.id);
  res.json({ comments });
}

export async function addComment(req: Request, res: Response) {
  const { text } = req.body;
  const comment = await commentService.addComment(req.params.id, req.userId!, text);
  res.status(201).json({ comment });
}

export async function deleteComment(req: Request, res: Response) {
  await commentService.deleteComment(req.params.commentId, req.userId!);
  res.status(204).send();
}
