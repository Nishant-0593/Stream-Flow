import { Like } from '../models/Like.js';
import { Video } from '../models/Video.js';
import { NotFoundError } from '../utils/errors.js';

export async function toggleLike(videoId: string, userId: string, value: 1 | -1) {
  const video = await Video.findById(videoId);
  if (!video) throw new NotFoundError('Video');

  const existing = await Like.findOne({ userId, videoId });

  if (existing) {
    if (existing.value === value) {
      await Like.deleteOne({ _id: existing._id });
      await Video.findByIdAndUpdate(videoId, {
        $inc: { likeCount: value === 1 ? -1 : 0 },
      });
      return { action: 'removed', likeCount: Math.max(0, (video.likeCount || 0) + (value === 1 ? -1 : 0)) };
    } else {
      existing.value = value;
      await existing.save();
      const inc = value === 1 ? 1 : -1;
      await Video.findByIdAndUpdate(videoId, {
        $inc: { likeCount: inc },
      });
      return { action: 'switched', likeCount: Math.max(0, (video.likeCount || 0) + inc) };
    }
  } else {
    await Like.create({ userId, videoId, value });
    if (value === 1) {
      await Video.findByIdAndUpdate(videoId, { $inc: { likeCount: 1 } });
    }
    return { action: 'added', likeCount: (video.likeCount || 0) + (value === 1 ? 1 : 0) };
  }
}

export async function getLikeStatus(videoId: string, userId?: string) {
  const video = await Video.findById(videoId);
  if (!video) throw new NotFoundError('Video');

  let userLike: 1 | -1 | 0 = 0;
  if (userId) {
    const like = await Like.findOne({ userId, videoId });
    if (like) userLike = like.value as 1 | -1;
  }

  const likeCount = await Like.countDocuments({ videoId, value: 1 });
  const dislikeCount = await Like.countDocuments({ videoId, value: -1 });

  return { userLike, likeCount, dislikeCount };
}
