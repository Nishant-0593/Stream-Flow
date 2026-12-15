import mongoose, { Schema, type Document } from 'mongoose';

export interface VideoViewDocument extends Document {
  videoId: string;
  viewerKey: string;
  createdAt: Date;
}

const videoViewSchema = new Schema<VideoViewDocument>(
  {
    videoId: {
      type: String,
      required: true,
    },
    viewerKey: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

videoViewSchema.index({ videoId: 1, viewerKey: 1 }, { unique: true });

export const VideoView = mongoose.model<VideoViewDocument>('VideoView', videoViewSchema);
