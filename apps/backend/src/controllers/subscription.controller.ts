import type { Request, Response } from 'express';
import * as subscriptionService from '../services/subscription.service.js';
import type { CursorPaginationInput } from '@streamvault/shared';


export async function getStatus(req: Request, res: Response) {
  const { channelId } = req.params;
  const userId = req.userId; 
  const result = await subscriptionService.getStatus(channelId, userId);
  res.json(result);
}


export async function subscribe(req: Request, res: Response) {
  const { channelId } = req.params;
  const subscriberId = req.userId!;
  const result = await subscriptionService.subscribe(subscriberId, channelId);
  res.json(result);
}


export async function unsubscribe(req: Request, res: Response) {
  const { channelId } = req.params;
  const subscriberId = req.userId!;
  const result = await subscriptionService.unsubscribe(subscriberId, channelId);
  res.json(result);
}


export async function feed(req: Request, res: Response) {
  const { cursor, limit } = req.query as unknown as CursorPaginationInput;
  const subscriberId = req.userId!;
  const result = await subscriptionService.feed(subscriberId, cursor, limit);
  res.json(result);
}
