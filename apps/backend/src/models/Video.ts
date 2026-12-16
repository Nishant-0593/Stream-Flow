

import mongoose, { Schema, type Document } from 'mongoose';
import { VideoStatus, VideoQuality } from '@streamvault/shared';
import type { IVideo, IRendition } from '@streamvault/shared';

export interface VideoDocument extends Omit<IVideo, '_id'>, Document {
  
  uploadId?: string;
  
  partSize?: number;
}


const renditionSchema = new Schema<IRendition>(
  {
    quality: { type: String, enum: Object.values(VideoQuality), required: true },
    url: { type: String, required: true },
  },
  { _id: false },
);

const videoSchema = new Schema<VideoDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      default: '',
      maxlength: 5000,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    
    channelId: {
      type: String,
      required: true,
      index: true, 
    },
    channelName: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(VideoStatus),
      default: VideoStatus.UPLOADED,
      index: true,
    },
    
    rawKey: {
      type: String,
      required: true,
    },
    
    uploadId: { type: String },
    
    partSize: { type: Number },
    
    hlsMasterUrl: { type: String },
    
    thumbnailUrl: { type: String },
    
    renditions: { type: [renditionSchema], default: [] },
    
    durationSec: { type: Number },
    viewCount: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    
    publishedAt: { type: Date, index: true },
    
    jobId: { type: String },
    
    failedReason: { type: String },
    
    progress: { type: Number, default: 0 },
    fileSize: { type: Number },
    mimeType: { type: String },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete (ret as any).__v;
        return ret;
      },
    },
  },
);

videoSchema.virtual('formattedDuration').get(function () {
  const sec = this.durationSec ?? 0;
  if (sec <= 0) return '00:00';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
});



videoSchema.index({ publishedAt: -1, _id: -1 });


videoSchema.index({ title: 'text', description: 'text' });

export const Video = mongoose.model<VideoDocument>('Video', videoSchema);
