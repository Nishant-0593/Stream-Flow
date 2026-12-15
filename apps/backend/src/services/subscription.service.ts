import { Subscription } from '../models/Subscription.js';
import { User } from '../models/User.js';
import { Video } from '../models/Video.js';
import { VideoStatus } from '@streamvault/shared';
import { NotFoundError, ConflictError } from '../utils/errors.js';


export async function getStatus(channelId: string, viewerId?: string) {
  const channel = await User.findById(channelId);
  if (!channel) throw new NotFoundError('User');
  const subscriberCount = channel.subscriberCount ?? 0;
  let subscribed = false;
  if (viewerId) {
    const sub = await Subscription.findOne({ subscriberId: viewerId, channelId });
    subscribed = !!sub;
  }
  return { subscribed, subscriberCount };
}


export async function subscribe(subscriberId: string, channelId: string) {
  
  const channel = await User.findById(channelId);
  if (!channel) throw new NotFoundError('User');
  
  try {
    await Subscription.create({ subscriberId, channelId });
  } catch (err: any) {
    
    if (err.code === 11000) {
      throw new ConflictError('Already subscribed');
    }
    throw err;
  }
  
  await User.updateOne({ _id: channelId }, { $inc: { subscriberCount: 1 } });
  return { success: true };
}


export async function unsubscribe(subscriberId: string, channelId: string) {
  const result = await Subscription.deleteOne({ subscriberId, channelId });
  if (result.deletedCount === 0) {
    throw new NotFoundError('Subscription');
  }
  
  await User.updateOne({ _id: channelId }, { $inc: { subscriberCount: -1 } });
  return { success: true };
}


export async function feed(subscriberId: string, cursor?: string, limit = 20) {
  
  const subs = await Subscription.find({ subscriberId }).select('channelId').lean();
  const channelIds = subs.map((s) => s.channelId);
  if (channelIds.length === 0) {
    return { data: [], nextCursor: null };
  }
  
  const query: any = {
    channelId: { $in: channelIds },
    status: VideoStatus.READY,
  };
  const docs = await Video.find(query)
    .sort({ publishedAt: -1, _id: -1 })
    .limit(limit + 1)
    .lean();
  const hasMore = docs.length > limit;
  const data = hasMore ? docs.slice(0, limit) : docs;
  const nextCursor = hasMore ? Buffer.from(`${data[data.length - 1]._id}`).toString('base64') : null;
  return { data, nextCursor };
}
