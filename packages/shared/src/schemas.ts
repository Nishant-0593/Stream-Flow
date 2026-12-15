

import { z } from 'zod';





export const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores',
    ),
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be at most 100 characters'),
  displayName: z
    .string()
    .min(1, 'Display name is required')
    .max(50, 'Display name must be at most 50 characters'),
});

export const loginSchema = z.object({
  email: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Channel name is required')
    .max(50, 'Channel name must be at most 50 characters')
    .optional(),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores',
    )
    .optional(),
  channelDescription: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters')
    .optional(),
  avatarUrl: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === '' ||
        v.startsWith('/api/uploads/files/') ||
        v.startsWith('http://') ||
        v.startsWith('https://'),
      'Invalid avatar URL',
    )
    .optional(),
});





export const updateVideoSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
});





export const initiateUploadSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be at most 200 characters'),
  description: z.string().max(5000).optional().default(''),
  filename: z.string().min(1, 'Filename is required'),
  fileSize: z
    .number()
    .positive('File size must be positive')
    .max(5 * 1024 * 1024 * 1024, 'File size must be at most 5 GB'),
  mimeType: z
    .string()
    .refine((v) => v.startsWith('video/'), 'Only video files are allowed'),
});

export const completeUploadSchema = z.object({
  uploadId: z.string().min(1),
  key: z.string().min(1),
  parts: z
    .array(
      z.object({
        partNumber: z.number().int().positive(),
        etag: z.string().min(1),
      }),
    )
    .min(1, 'At least one part is required'),
});





export const createCommentSchema = z.object({
  text: z
    .string()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment must be at most 2000 characters'),
  parentId: z.string().optional(),
});





export const createPlaylistSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional().default(''),
  visibility: z.enum(['public', 'private']).default('private'),
});

export const updatePlaylistSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  visibility: z.enum(['public', 'private']).optional(),
});






export const cursorPaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});





export const searchSchema = z.object({
  q: z.string().min(1, 'Search query is required').max(200),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});





export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateVideoInput = z.infer<typeof updateVideoSchema>;
export type InitiateUploadInput = z.infer<typeof initiateUploadSchema>;
export type CompleteUploadInput = z.infer<typeof completeUploadSchema>;
export type CursorPaginationInput = z.infer<typeof cursorPaginationSchema>;
export type SearchInput = z.infer<typeof searchSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CreatePlaylistInput = z.infer<typeof createPlaylistSchema>;
export type UpdatePlaylistInput = z.infer<typeof updatePlaylistSchema>;
