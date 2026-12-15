import { useParams, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { api, resolveMediaUrl } from '../services/api';
import { useAuthStore } from '../stores/authStore';

interface ApiVideo {
  _id: string;
  title: string;
  description: string;
  userId: string;
  channelId: string;
  channelName: string;
  channelUsername?: string;
  channelAvatarUrl?: string;
  videoUrl?: string;
  hlsMasterUrl?: string;
  hlsUrl?: string;
  rawKey?: string;
  thumbnailUrl?: string;
  durationSec?: number;
  viewCount: number;
  likeCount: number;
  publishedAt?: string;
  createdAt: string;
}

interface ApiComment {
  _id: string;
  videoId: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  text: string;
  createdAt: string;
}

function formatViews(count: number): string {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return `${count}`;
}

function formatDuration(sec?: number): string {
  if (!sec || sec <= 0) return '00:00';
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function timeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  return `${Math.floor(diffInSeconds / 2592000)}mo ago`;
}

export default function WatchPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();

  const [video, setVideo] = useState<ApiVideo | null>(null);
  const [upNext, setUpNext] = useState<ApiVideo[]>([]);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [userLike, setUserLike] = useState<1 | -1 | 0>(0);
  const [likeCount, setLikeCount] = useState(0);
  const [dislikeCount, setDislikeCount] = useState(0);
  const [comments, setComments] = useState<ApiComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [copied, setCopied] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [playbackError, setPlaybackError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setPlaybackError('');

    Promise.all([
      api.get(`/videos/${id}`),
      api.get('/videos'),
      api.get(`/videos/${id}/like-status`).catch(() => ({ data: { userLike: 0, likeCount: 0, dislikeCount: 0 } })),
      api.get(`/videos/${id}/comments`).catch(() => ({ data: { comments: [] } })),
    ])
      .then(async ([videoRes, listRes, likeRes, commentRes]) => {
        if (!active) return;
        const v: ApiVideo = videoRes.data.video;
        setVideo(v);
        const list: ApiVideo[] = listRes.data.data || [];
        setUpNext(list.filter((item) => item._id !== id));

        setUserLike(likeRes.data.userLike ?? 0);
        setLikeCount(likeRes.data.likeCount ?? v.likeCount ?? 0);
        setDislikeCount(likeRes.data.dislikeCount ?? 0);
        setComments(commentRes.data.comments || []);

        api
          .post(`/videos/${id}/view`)
          .then((res) => {
            if (!active || !res.data?.counted) return;
            setVideo((prev) =>
              prev ? { ...prev, viewCount: (prev.viewCount || 0) + 1 } : prev,
            );
          })
          .catch(() => {});

        try {
          const subRes = await api.get(`/subscriptions/${v.channelId}`);
          if (!active) return;
          setIsSubscribed(Boolean(subRes.data.subscribed));
          setSubscriberCount(subRes.data.subscriberCount ?? 0);
        } catch {
          if (active) setSubscriberCount(0);
        }
      })
      .catch(() => {
        if (active) setVideo(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="aspect-video w-full skeleton rounded-2xl" />
          <div className="h-6 w-2/3 skeleton" />
        </div>
        <div className="space-y-3">
          <div className="h-24 w-full skeleton rounded-xl" />
          <div className="h-24 w-full skeleton rounded-xl" />
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="card p-12 text-center max-w-lg mx-auto my-12 space-y-4">
        <h2 className="text-xl font-bold">Video not found</h2>
        <p className="text-white/60 text-sm">
          The requested video does not exist or has been removed.
        </p>
        <Link to="/" className="btn-primary inline-flex text-sm">
          Back to Home
        </Link>
      </div>
    );
  }

  const playableUrl = resolveMediaUrl(video.videoUrl || video.hlsMasterUrl || video.hlsUrl || video.rawKey || '');
  const isOwnVideo = currentUser?._id === video.channelId;
  const channelLink = `/channel/${encodeURIComponent(video.channelUsername || video.channelName)}`;
  const channelAvatar =
    resolveMediaUrl(video.channelAvatarUrl) ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(video.channelName)}`;

  async function handleSubscribe() {
    if (!video) return;
    if (!currentUser) {
      navigate('/login');
      return;
    }
    try {
      if (isSubscribed) {
        await api.delete(`/subscriptions/${video.channelId}/subscribe`);
        setIsSubscribed(false);
        setSubscriberCount((prev) => Math.max(0, prev - 1));
      } else {
        await api.post(`/subscriptions/${video.channelId}/subscribe`);
        setIsSubscribed(true);
        setSubscriberCount((prev) => prev + 1);
      }
    } catch {
      return;
    }
  }

  async function handleLike(value: 1 | -1) {
    if (!video) return;
    if (!currentUser) {
      navigate('/login');
      return;
    }
    try {
      const endpoint = value === 1 ? `/videos/${video._id}/like` : `/videos/${video._id}/dislike`;
      await api.post(endpoint);
      const statusRes = await api.get(`/videos/${video._id}/like-status`);
      setUserLike(statusRes.data.userLike ?? 0);
      setLikeCount(statusRes.data.likeCount ?? 0);
      setDislikeCount(statusRes.data.dislikeCount ?? 0);
    } catch {
      return;
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!video) return;
    if (!currentUser) {
      navigate('/login');
      return;
    }
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const { data } = await api.post(`/videos/${video._id}/comments`, {
        text: commentText.trim(),
      });
      setComments((prev) => [data.comment, ...prev]);
      setCommentText('');
    } catch {
      return;
    } finally {
      setPostingComment(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!video) return;
    try {
      await api.delete(`/videos/${video._id}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch {
      return;
    }
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-5">
        <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/10 relative">
          {playableUrl ? (
            <video
              key={playableUrl}
              src={playableUrl}
              poster={resolveMediaUrl(video.thumbnailUrl)}
              controls
              playsInline
              preload="metadata"
              onError={() =>
                setPlaybackError('Unable to play this video source. Check that the video URL is accessible.')
              }
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white/60 text-sm">
              No playable video URL available.
            </div>
          )}
        </div>

        {playbackError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
            {playbackError}
          </div>
        )}

        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
          {video.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Link to={channelLink}>
              <img
                src={channelAvatar}
                alt={video.channelName}
                className="w-11 h-11 rounded-full object-cover ring-2 ring-brand-500/30 hover:opacity-90 transition-opacity bg-white/10"
              />
            </Link>
            <div>
              <Link
                to={channelLink}
                className="font-semibold text-white hover:text-brand-400 transition-colors block text-base leading-tight"
              >
                {video.channelName}
              </Link>
              <span className="text-xs text-white/50">
                {formatViews(subscriberCount)} subscribers
              </span>
            </div>
            {!isOwnVideo && (
              <button
                onClick={handleSubscribe}
                className={`ml-3 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  isSubscribed
                    ? 'bg-white/15 text-white hover:bg-white/20'
                    : 'bg-white text-surface-900 hover:bg-white/90 shadow-md'
                }`}
              >
                {isSubscribed ? 'Subscribed ✓' : 'Subscribe'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-full bg-white/10 overflow-hidden border border-white/10">
              <button
                type="button"
                onClick={() => handleLike(1)}
                className={`h-9 px-3.5 text-sm flex items-center gap-1.5 transition-colors ${
                  userLike === 1 ? 'bg-brand-600 text-white' : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <svg className="w-4 h-4" fill={userLike === 1 ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                </svg>
                <span>{formatViews(likeCount)}</span>
              </button>
              <div className="w-px h-5 bg-white/15" />
              <button
                type="button"
                onClick={() => handleLike(-1)}
                className={`h-9 px-3.5 text-sm flex items-center gap-1.5 transition-colors ${
                  userLike === -1 ? 'bg-red-500/80 text-white' : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <svg className="w-4 h-4" fill={userLike === -1 ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                </svg>
                {dislikeCount > 0 && <span>{formatViews(dislikeCount)}</span>}
              </button>
            </div>

            <button
              onClick={handleShare}
              className="btn-secondary h-9 px-4 rounded-full text-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                />
              </svg>
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>

        <div className="card p-4 rounded-xl space-y-2 bg-surface-800/80">
          <div className="text-sm font-semibold text-white/90 flex items-center gap-3">
            <span>{formatViews(video.viewCount || 0)} views</span>
            <span>•</span>
            <span>{timeAgo(video.publishedAt || video.createdAt)}</span>
          </div>
          <p
            className={`text-sm text-white/80 whitespace-pre-wrap leading-relaxed ${
              descExpanded ? '' : 'line-clamp-2'
            }`}
          >
            {video.description || 'No description provided.'}
          </p>
          {video.description && video.description.length > 100 && (
            <button
              onClick={() => setDescExpanded(!descExpanded)}
              className="text-xs text-brand-400 font-semibold hover:underline"
            >
              {descExpanded ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>

        <div className="space-y-4 pt-2">
          <h2 className="font-bold text-base text-white">
            {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
          </h2>

          {currentUser ? (
            <form onSubmit={handleAddComment} className="flex gap-3 items-start">
              <img
                src={
                  resolveMediaUrl(currentUser.avatarUrl) ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentUser.username)}`
                }
                alt={currentUser.displayName}
                className="w-9 h-9 rounded-full object-cover bg-white/10 shrink-0"
              />
              <div className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="input text-sm flex-1"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  className="btn-primary px-4 text-xs font-semibold shrink-0"
                >
                  {postingComment ? 'Posting...' : 'Comment'}
                </button>
              </div>
            </form>
          ) : (
            <div className="card p-3 flex items-center justify-between text-xs text-white/60">
              <span>Sign in to post a comment.</span>
              <Link to="/login" className="text-brand-400 font-semibold hover:underline">
                Sign In
              </Link>
            </div>
          )}

          <div className="space-y-4">
            {comments.map((comment) => (
              <div key={comment._id} className="flex gap-3 items-start">
                <img
                  src={
                    resolveMediaUrl(comment.avatarUrl) ||
                    `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(comment.displayName)}`
                  }
                  alt={comment.displayName}
                  className="w-9 h-9 rounded-full object-cover bg-white/10 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{comment.displayName}</span>
                    <span className="text-[11px] text-white/40">{timeAgo(comment.createdAt)}</span>
                  </div>
                  <p className="text-sm text-white/85 mt-1 break-words">{comment.text}</p>
                </div>
                {currentUser?._id === comment.userId && (
                  <button
                    type="button"
                    onClick={() => handleDeleteComment(comment._id)}
                    className="text-xs text-white/40 hover:text-red-400 transition-colors px-2 py-1"
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="font-bold text-base text-white/90">Up Next</h2>
        {upNext.length === 0 ? (
          <p className="text-xs text-white/50">No other videos yet.</p>
        ) : (
          <div className="space-y-3">
            {upNext.map((rec) => (
              <Link
                key={rec._id}
                to={`/watch/${rec._id}`}
                className="group flex gap-3 card p-2 hover:bg-surface-800 transition-colors"
              >
                <div className="relative aspect-video w-36 shrink-0 rounded-lg overflow-hidden bg-black">
                  <img
                    src={
                      resolveMediaUrl(rec.thumbnailUrl) ||
                      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'
                    }
                    alt={rec.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  {rec.durationSec ? (
                    <span className="absolute bottom-1 right-1 bg-black/80 px-1 py-0.5 rounded text-[10px] font-semibold text-white">
                      {formatDuration(rec.durationSec)}
                    </span>
                  ) : null}
                </div>
                <div className="flex-1 min-w-0 py-0.5">
                  <h3 className="font-medium text-xs text-white leading-tight line-clamp-2 group-hover:text-brand-400 transition-colors">
                    {rec.title}
                  </h3>
                  <p className="text-[11px] text-white/50 mt-1 truncate">
                    {rec.channelName}
                  </p>
                  <p className="text-[11px] text-white/40 mt-0.5">
                    {formatViews(rec.viewCount || 0)} views
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
