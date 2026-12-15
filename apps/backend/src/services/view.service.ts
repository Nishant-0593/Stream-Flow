import { Video } from '../models/Video.js';
import { VideoView } from '../models/VideoView.js';
import { NotFoundError } from '../utils/errors.js';

export async function recordView(
  videoId: string,
  viewerKey: string,
): Promise<boolean> {
  const exists = await Video.exists({ _id: videoId });
  if (!exists) throw new NotFoundError('Video');

  try {
    await VideoView.create({ videoId, viewerKey });
    await Video.findByIdAndUpdate(videoId, { $inc: { viewCount: 1 } });
    return true;
  } catch (err: any) {
    // Unique index violation (11000) means this user/viewer already viewed this video
    if (err?.code === 11000) {
      return false;
    }
    throw err;
  }
}
