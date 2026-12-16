import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, resolveMediaUrl } from '../services/api';

interface ApiVideo {
  _id: string;
  title: string;
  description: string;
  channelId: string;
  channelName: string;
  channelUsername?: string;
  channelAvatarUrl?: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  durationSec?: number;
  viewCount: number;
  publishedAt?: string;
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

export default function HomePage() {
  const [videos, setVideos] = useState<ApiVideo[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/videos?limit=12')
      .then(({ data }) => {
        if (!active) return;
        setVideos(data.data || []);
        setNextCursor(data.nextCursor ?? null);
        setHasMore(Boolean(data.hasMore));
        setError('');
      })
      .catch(() => {
        if (!active) return;
        setError('Could not load videos from the server.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const { data } = await api.get(`/videos?limit=12&cursor=${encodeURIComponent(nextCursor)}`);
      setVideos((prev) => [...prev, ...(data.data || [])]);
      setNextCursor(data.nextCursor ?? null);
      setHasMore(Boolean(data.hasMore));
    } catch {
      setError('Could not load more videos.');
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 py-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-video w-full skeleton rounded-xl" />
            <div className="h-4 w-3/4 skeleton" />
            <div className="h-3 w-1/2 skeleton" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      {videos.length === 0 ? (
        <div className="text-center py-16 card p-8 border-dashed max-w-lg mx-auto space-y-4">
          <h2 className="text-xl font-bold text-white">No videos yet</h2>
          <p className="text-white/60 text-sm">
            Your MongoDB database has no published videos yet. Publish your first video to start streaming.
          </p>
          <Link to="/upload" className="btn-primary inline-flex text-sm">
            Upload Video
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-7">
          {videos.map((video) => (
            <div key={video._id} className="group flex flex-col space-y-3">
              <Link
                to={`/watch/${video._id}`}
                className="relative aspect-video w-full rounded-xl overflow-hidden bg-surface-800 block shadow-md group-hover:shadow-brand-600/10 transition-shadow"
              >
                <img
                  src={
                    resolveMediaUrl(video.thumbnailUrl) ||
                    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'
                  }
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                {video.durationSec ? (
                  <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-0.5 rounded text-[11px] font-semibold text-white tracking-wide">
                    {formatDuration(video.durationSec)}
                  </div>
                ) : null}
              </Link>

              <div className="flex gap-3">
                <Link
                  to={`/channel/${encodeURIComponent(video.channelUsername || video.channelName)}`}
                  className="shrink-0"
                >
                  <img
                    src={
                      resolveMediaUrl(video.channelAvatarUrl) ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(video.channelName)}`
                    }
                    alt={video.channelName}
                    className="w-9 h-9 rounded-full object-cover hover:opacity-80 transition-opacity ring-1 ring-white/10 bg-white/10"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/watch/${video._id}`}>
                    <h3 className="font-semibold text-sm leading-snug line-clamp-2 text-white group-hover:text-brand-400 transition-colors">
                      {video.title}
                    </h3>
                  </Link>
                  <Link
                    to={`/channel/${encodeURIComponent(video.channelUsername || video.channelName)}`}
                    className="text-xs text-white/60 hover:text-white transition-colors block mt-1 truncate"
                  >
                    {video.channelName}
                  </Link>
                  <div className="text-xs text-white/40 flex items-center gap-1.5 mt-0.5">
                    <span>{formatViews(video.viewCount || 0)} views</span>
                    <span>•</span>
                    <span>{timeAgo(video.publishedAt || video.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void handleLoadMore()}
            className="btn-secondary px-6 h-10 rounded-full text-sm font-medium"
          >
            {loadingMore ? 'Loading...' : 'Load More Videos'}
          </button>
        </div>
      )}
    </div>
  );
}
