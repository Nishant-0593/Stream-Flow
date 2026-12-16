

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { Video } from '../models/Video.js';
import { User } from '../models/User.js';
import { VideoStatus, type UpdateVideoInput } from '@streamvault/shared';
import { buildCursorFilter, paginateResults } from '../utils/cursor.js';
import { NotFoundError, ForbiddenError } from '../utils/errors.js';
import { S3_PUBLIC_URL } from '../config/s3.js';


function enrichVideo(video: any) {
  const v = video.toJSON ? video.toJSON() : { ...video };
  if (v.hlsKey) {
    v.hlsUrl = `${S3_PUBLIC_URL}/${v.hlsKey}/master.m3u8`;
  }
  if (v.thumbnailKey) {
    v.thumbnailUrl = `${S3_PUBLIC_URL}/${v.thumbnailKey}`;
  }
  v.videoUrl = v.hlsMasterUrl || v.hlsUrl || v.rawKey;
  return v;
}

async function enrichVideosWithUserData(videos: any[]) {
  const channelIds = [...new Set(videos.map((v: any) => v.channelId || v.userId))];
  const users = await User.find({ _id: { $in: channelIds } }).lean();
  const userMap = new Map(users.map((u: any) => [u._id.toString(), u]));

  return videos.map((v: any) => {
    const user = userMap.get(v.channelId || v.userId);
    if (user) {
      v.channelName = user.displayName || v.channelName;
      v.channelAvatarUrl = user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username || 'user'}`;
      v.channelUsername = user.username;
    }
    return v;
  });
}

export async function createVideo(
  userId: string,
  input: {
    title: string;
    description?: string;
    videoUrl: string;
    thumbnailUrl?: string;
    durationSec?: number;
  },
) {
  const user = await User.findById(userId);
  if (!user) throw new NotFoundError('User');

  const video = await Video.create({
    title: input.title,
    description: input.description ?? '',
    userId,
    channelId: userId,
    channelName: user.displayName || user.username,
    status: VideoStatus.READY,
    rawKey: input.videoUrl,
    hlsMasterUrl: input.videoUrl,
    thumbnailUrl: input.thumbnailUrl,
    durationSec: input.durationSec ?? 0,
    publishedAt: new Date(),
  });

  const enriched = enrichVideo(video);
  enriched.channelAvatarUrl = user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username || 'user'}`;
  enriched.channelUsername = user.username;
  return enriched;
}


export async function listVideos(cursor?: string, limit = 20) {
  const filter = buildCursorFilter(cursor, { status: VideoStatus.READY });

  
  const docs = await Video.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();

  const result = paginateResults(docs as any[], limit);
  const enriched = result.data.map(enrichVideo);
  const withUserData = await enrichVideosWithUserData(enriched);
  return {
    ...result,
    data: withUserData,
  };
}


export async function listVideosByUser(
  userId: string,
  cursor?: string,
  limit = 20,
  includeNonReady = false,
) {
  const baseFilter: Record<string, unknown> = { userId };
  if (!includeNonReady) {
    baseFilter.status = VideoStatus.READY;
  }

  const filter = buildCursorFilter(cursor, baseFilter);

  const docs = await Video.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();

  const result = paginateResults(docs as any[], limit);
  const enriched = result.data.map(enrichVideo);
  const withUserData = await enrichVideosWithUserData(enriched);
  return {
    ...result,
    data: withUserData,
  };
}


export async function getVideoById(videoId: string) {
  const video = await Video.findById(videoId);
  if (!video) throw new NotFoundError('Video');
  const enriched = enrichVideo(video);
  const withUserData = await enrichVideosWithUserData([enriched]);
  return withUserData[0];
}


export async function updateVideo(
  videoId: string,
  userId: string,
  input: UpdateVideoInput,
) {
  const video = await Video.findById(videoId);
  if (!video) throw new NotFoundError('Video');
  if (video.userId !== userId) throw new ForbiddenError('You can only edit your own videos');

  if (input.title !== undefined) video.title = input.title;
  if (input.description !== undefined) video.description = input.description;
  await video.save();

  return enrichVideo(video);
}


export async function deleteVideo(videoId: string, userId: string) {
  const video = await Video.findById(videoId);
  if (!video) throw new NotFoundError('Video');
  if (video.userId !== userId) throw new ForbiddenError('You can only delete your own videos');

  if (video.rawKey?.startsWith('/api/uploads/files/')) {
    const fileName = path.basename(video.rawKey);
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const filePath = path.resolve(__dirname, '../../uploads', fileName);
    fs.unlink(filePath, () => {});

    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
        bucketName: 'uploads',
      });
      const files = await bucket.find({ filename: fileName }).toArray();
      await Promise.all(files.map((f) => bucket.delete(f._id)));
    }
  }

  await Video.findByIdAndDelete(videoId);
}


export async function getChannelStats(userId: string) {
  const [agg] = await Video.aggregate([
    { $match: { userId, status: VideoStatus.READY } },
    {
      $group: {
        _id: '$userId',
        totalVideos: { $sum: 1 },
        totalViews: { $sum: { $ifNull: ['$viewCount', 0] } },
        totalLikes: { $sum: { $ifNull: ['$likeCount', 0] } },
      },
    },
  ]);

  return {
    totalVideos: agg?.totalVideos ?? 0,
    totalViews: agg?.totalViews ?? 0,
    totalLikes: agg?.totalLikes ?? 0,
  };
}

export async function searchVideos(query: string, cursor?: string, limit = 20) {
  const baseFilter = {
    $text: { $search: query },
    status: VideoStatus.READY,
  };

  const filter = buildCursorFilter(cursor, baseFilter);

  const docs = await Video.find(filter)
    .sort({ score: { $meta: 'textScore' }, _id: -1 })
    .limit(limit + 1)
    .lean();

  const result = paginateResults(docs as any[], limit);
  const enriched = result.data.map(enrichVideo);
  const withUserData = await enrichVideosWithUserData(enriched);
  return {
    ...result,
    data: withUserData,
  };
}
