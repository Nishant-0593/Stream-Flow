

import mongoose, { Schema, type Document } from 'mongoose';
import type { IComment } from '@streamvault/shared';

export interface CommentDocument extends Omit<IComment, '_id'>, Document {}

const commentSchema = new Schema<CommentDocument>(
  {
    videoId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    displayName: {
      type: String,
      required: true,
    },
    avatarUrl: { type: String },
    text: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    likeCount: { type: Number, default: 0 },
    
    parentId: {
      type: String,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete (ret as any).__v;
        return ret;
      },
    },
  },
);


commentSchema.index({ videoId: 1, createdAt: -1 });

export const Comment = mongoose.model<CommentDocument>('Comment', commentSchema);
