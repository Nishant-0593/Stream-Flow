import { Comment } from '../models/Comment.js';
import { User } from '../models/User.js';
import { Video } from '../models/Video.js';
import { NotFoundError } from '../utils/errors.js';

export async function getComments(videoId: string) {
  const video = await Video.findById(videoId);
  if (!video) throw new NotFoundError('Video');

  const comments = await Comment.find({ videoId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return comments;
}

export async function addComment(videoId: string, userId: string, text: string) {
  const video = await Video.findById(videoId);
  if (!video) throw new NotFoundError('Video');

  const user = await User.findById(userId);
  if (!user) throw new NotFoundError('User');

  const comment = await Comment.create({
    videoId,
    userId,
    displayName: user.displayName || user.username,
    avatarUrl: user.avatarUrl,
    text,
  });

  return comment.toJSON();
}

export async function deleteComment(commentId: string, userId: string) {
  const comment = await Comment.findById(commentId);
  if (!comment) throw new NotFoundError('Comment');
  if (comment.userId !== userId) {
    throw new Error('You can only delete your own comments');
  }
  await Comment.findByIdAndDelete(commentId);
}
