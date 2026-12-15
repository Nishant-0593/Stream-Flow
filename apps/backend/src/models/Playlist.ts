

import mongoose, { Schema, type Document } from 'mongoose';
import type { IPlaylist, IPlaylistItem } from '@streamvault/shared';

export interface PlaylistDocument extends Omit<IPlaylist, '_id'>, Document {}

const playlistItemSchema = new Schema<IPlaylistItem>(
  {
    videoId: { type: String, required: true },
    addedAt: { type: String, default: () => new Date().toISOString() },
  },
  { _id: false },
);

const playlistSchema = new Schema<PlaylistDocument>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      default: '',
      maxlength: 500,
    },
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'private',
    },
    items: {
      type: [playlistItemSchema],
      default: [],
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


playlistSchema.index({ userId: 1, createdAt: -1 });

export const Playlist = mongoose.model<PlaylistDocument>('Playlist', playlistSchema);
