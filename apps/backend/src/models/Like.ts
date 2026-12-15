import mongoose, { Schema, type Document } from 'mongoose';

export interface LikeDocument extends Document {
  userId: string;
  videoId: string;
  value: number;
  createdAt: Date;
}

const likeSchema = new Schema<LikeDocument>(
  {
    userId: {
      type: String,
      required: true,
    },
    videoId: {
      type: String,
      required: true,
    },
    value: {
      type: Number,
      required: true,
      enum: [1, -1],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete (ret as any).__v;
        return ret;
      },
    },
  },
);

likeSchema.index({ userId: 1, videoId: 1 }, { unique: true });
likeSchema.index({ videoId: 1 });

export const Like = mongoose.model<LikeDocument>('Like', likeSchema);
