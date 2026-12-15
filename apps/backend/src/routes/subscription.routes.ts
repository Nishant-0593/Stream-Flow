import { Router } from 'express';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as subscriptionController from '../controllers/subscription.controller.js';

export const subscriptionRouter = Router();

subscriptionRouter.get('/feed', requireAuth, asyncHandler(subscriptionController.feed));
subscriptionRouter.get('/:channelId', optionalAuth, asyncHandler(subscriptionController.getStatus));
subscriptionRouter.post('/:channelId/subscribe', requireAuth, asyncHandler(subscriptionController.subscribe));
subscriptionRouter.delete('/:channelId/subscribe', requireAuth, asyncHandler(subscriptionController.unsubscribe));
