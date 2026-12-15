import { useSearchParams, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { api, resolveMediaUrl } from '../services/api';

interface ApiVideo {
  _id: string;
  title: string;
  description: string;
  channelName: string;
  channelUsername?: string;
  channelAvatarUrl?: string;
  thumbnailUrl?: string;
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

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState<ApiVideo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const req = query.trim()
      ? api.get(`/videos/search?q=${encodeURIComponent(query.trim())}`)
      : api.get('/videos');

    req
      .then(({ data }) => {
        if (active) setResults(data.data || []);
      })
      .catch(() => {
        if (active) setResults([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="animate-fade-in space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <h1 className="text-xl font-bold">
          Search results for{' '}
          <span className="text-brand-400">"{query || 'All'}"</span>
        </h1>
        <span className="text-xs text-white/50">{results.length} videos found</span>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="h-32 skeleton rounded-xl" />
          <div className="h-32 skeleton rounded-xl" />
        </div>
      ) : results.length === 0 ? (
        <div className="card p-12 text-center space-y-4 max-w-md mx-auto">
          <p className="text-white/60 text-sm">
            No matching videos found for "{query}".
          </p>
          <Link to="/" className="btn-primary inline-flex text-xs">
            Browse All Videos
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {results.map((video) => (
            <Link
              key={video._id}
              to={`/watch/${video._id}`}
              className="card p-3 sm:p-4 flex flex-col sm:flex-row gap-4 hover:bg-surface-800 transition-colors group"
            >
              <div className="relative aspect-video w-full sm:w-64 shrink-0 rounded-xl overflow-hidden bg-surface-900">
                <img
                  src={
                    resolveMediaUrl(video.thumbnailUrl) ||
                    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'
                  }
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {video.durationSec ? (
                  <span className="absolute bottom-2 right-2 bg-black/80 px-2 py-0.5 rounded text-[11px] font-semibold text-white">
                    {formatDuration(video.durationSec)}
                  </span>
                ) : null}
              </div>
              <div className="flex-1 space-y-2 min-w-0">
                <h2 className="font-semibold text-base text-white group-hover:text-brand-400 transition-colors line-clamp-2">
                  {video.title}
                </h2>
                <div className="text-xs text-white/40 flex items-center gap-2">
                  <span>{formatViews(video.viewCount || 0)} views</span>
                  <span>•</span>
                  <span>{timeAgo(video.publishedAt || video.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2 py-1">
                  <img
                    src={
                      resolveMediaUrl(video.channelAvatarUrl) ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(video.channelName)}`
                    }
                    alt={video.channelName}
                    className="w-6 h-6 rounded-full object-cover bg-white/10"
                  />
                  <span className="text-xs text-white/70">{video.channelName}</span>
                </div>
                <p className="text-xs text-white/50 line-clamp-2">
                  {video.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
