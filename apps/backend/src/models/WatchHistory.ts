

import mongoose, { Schema, type Document } from 'mongoose';
import type { IWatchHistory } from '@streamvault/shared';

export interface WatchHistoryDocument extends Omit<IWatchHistory, '_id' | 'watchedAt'>, Document {
  watchedAt: Date;
}

const watchHistorySchema = new Schema<WatchHistoryDocument>(
  {
    userId: {
      type: String,
      required: true,
    },
    videoId: {
      type: String,
      required: true,
    },
    
    watchedSec: {
      type: Number,
      default: 0,
    },
    
    watchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete (ret as any).__v;
        return ret;
      },
    },
  },
);


watchHistorySchema.index(
  { userId: 1, videoId: 1 },
  { unique: true },
);


watchHistorySchema.index({ userId: 1, watchedAt: -1 });

export const WatchHistory = mongoose.model<WatchHistoryDocument>(
  'WatchHistory',
  watchHistorySchema,
);
