

import mongoose, { Schema, type Document } from 'mongoose';
import type { ISubscription } from '@streamvault/shared';

export interface SubscriptionDocument extends Omit<ISubscription, '_id'>, Document {}

const subscriptionSchema = new Schema<SubscriptionDocument>(
  {
    subscriberId: {
      type: String,
      required: true,
    },
    channelId: {
      type: String,
      required: true,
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


subscriptionSchema.index(
  { subscriberId: 1, channelId: 1 },
  { unique: true },
);


subscriptionSchema.index({ channelId: 1 });

export const Subscription = mongoose.model<SubscriptionDocument>(
  'Subscription',
  subscriptionSchema,
);
