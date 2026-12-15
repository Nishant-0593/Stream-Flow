import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authController from '../controllers/auth.controller.js';
import { registerSchema, loginSchema, updateProfileSchema } from '@streamvault/shared';

const updateAvatarSchema = z.object({
  avatarUrl: z
    .string()
    .trim()
    .min(1)
    .refine(
      (v) => v.startsWith('/api/uploads/files/') || v.startsWith('http://') || v.startsWith('https://'),
      'Invalid avatar URL',
    ),
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 10 : 100,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many auth attempts, please try again later.' } },
});

export const authRouter = Router();

authRouter.post('/register', authRateLimit, validate(registerSchema), asyncHandler(authController.register));
authRouter.post('/login', authRateLimit, validate(loginSchema), asyncHandler(authController.login));
authRouter.post('/refresh', asyncHandler(authController.refresh));
authRouter.post('/logout', asyncHandler(authController.logout));
authRouter.get('/me', requireAuth, asyncHandler(authController.me));
authRouter.patch('/avatar', requireAuth, validate(updateAvatarSchema), asyncHandler(authController.updateAvatar));
authRouter.patch('/profile', requireAuth, validate(updateProfileSchema), asyncHandler(authController.updateProfile));
