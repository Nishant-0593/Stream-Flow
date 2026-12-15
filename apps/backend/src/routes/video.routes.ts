import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as videoController from '../controllers/video.controller.js';
import * as likeController from '../controllers/like.controller.js';
import * as commentController from '../controllers/comment.controller.js';
import { updateVideoSchema, cursorPaginationSchema, searchSchema } from '@streamvault/shared';

const createVideoSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  videoUrl: z
    .string()
    .trim()
    .min(1)
    .refine(
      (v) => v.startsWith('/api/uploads/files/') || v.startsWith('http://') || v.startsWith('https://'),
      'Invalid video URL',
    ),
  thumbnailUrl: z
    .string()
    .trim()
    .refine(
      (v) =>
        v.startsWith('/api/uploads/files/') ||
        v.startsWith('http://') ||
        v.startsWith('https://'),
      'Invalid thumbnail URL',
    )
    .optional(),
  durationSec: z.number().nonnegative().optional(),
});

const addCommentSchema = z.object({
  text: z.string().trim().min(1).max(2000),
});

export const videoRouter = Router();

videoRouter.get('/', optionalAuth, validate(cursorPaginationSchema, 'query'), asyncHandler(videoController.listVideos));
videoRouter.post('/', requireAuth, validate(createVideoSchema), asyncHandler(videoController.createVideo));
videoRouter.get('/search', validate(searchSchema, 'query'), asyncHandler(videoController.searchVideos));
videoRouter.get('/channel/:username', validate(cursorPaginationSchema, 'query'), asyncHandler(videoController.listChannelVideos));
videoRouter.get('/my/uploads', requireAuth, validate(cursorPaginationSchema, 'query'), asyncHandler(videoController.listMyVideos));
videoRouter.get('/:id', optionalAuth, asyncHandler(videoController.getVideo));

videoRouter.patch('/:id', requireAuth, validate(updateVideoSchema), asyncHandler(videoController.updateVideo));
videoRouter.delete('/:id', requireAuth, asyncHandler(videoController.deleteVideo));
videoRouter.post('/:id/view', optionalAuth, asyncHandler(videoController.recordView));

videoRouter.post('/:id/like', requireAuth, asyncHandler(likeController.like));
videoRouter.post('/:id/dislike', requireAuth, asyncHandler(likeController.dislike));
videoRouter.get('/:id/like-status', optionalAuth, asyncHandler(likeController.getLikeStatus));

videoRouter.get('/:id/comments', asyncHandler(commentController.getComments));
videoRouter.post('/:id/comments', requireAuth, validate(addCommentSchema), asyncHandler(commentController.addComment));
videoRouter.delete('/:id/comments/:commentId', requireAuth, asyncHandler(commentController.deleteComment));
