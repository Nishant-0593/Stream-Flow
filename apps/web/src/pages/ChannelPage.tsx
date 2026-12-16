import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { api, resolveMediaUrl } from '../services/api';
import { useAuthStore } from '../stores/authStore';

interface ChannelUser {
  _id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  subscriberCount: number;
  channelDescription?: string;
}

interface ChannelVideo {
  _id: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  durationSec?: number;
  viewCount: number;
  publishedAt?: string;
  createdAt: string;
}

interface ChannelStats {
  totalVideos: number;
  totalViews: number;
  totalLikes: number;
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

export default function ChannelPage() {
  const { username } = useParams<{ username: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const decodedName = decodeURIComponent(username || '');
  const navigate = useNavigate();
  const { user: currentUser, setUser } = useAuthStore();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [channel, setChannel] = useState<ChannelUser | null>(null);
  const [videos, setVideos] = useState<ChannelVideo[]>([]);
  const [stats, setStats] = useState<ChannelStats | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [updatingAvatar, setUpdatingAvatar] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [editingVideo, setEditingVideo] = useState<ChannelVideo | null>(null);
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoDescInput, setVideoDescInput] = useState('');
  const [savingVideo, setSavingVideo] = useState(false);
  const [videoEditError, setVideoEditError] = useState('');

  useEffect(() => {
    if (!decodedName) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    api
      .get(`/videos/channel/${encodeURIComponent(decodedName)}`)
      .then(async ({ data }) => {
        if (!active) return;
        const ch: ChannelUser = data.channel;
        setChannel(ch);
        setVideos(data.data || []);
        setStats(data.stats ?? null);
        setSubscriberCount(ch.subscriberCount ?? 0);

        try {
          const subRes = await api.get(`/subscriptions/${ch._id}`);
          if (!active) return;
          setIsSubscribed(Boolean(subRes.data.subscribed));
          setSubscriberCount(subRes.data.subscriberCount ?? ch.subscriberCount ?? 0);
        } catch {
          if (active) setIsSubscribed(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [decodedName]);

  useEffect(() => {
    if (
      searchParams.get('edit') === '1' &&
      channel &&
      currentUser?._id === channel._id
    ) {
      setEditDisplayName(channel.displayName);
      setEditUsername(channel.username);
      setEditDescription(channel.channelDescription || '');
      setProfileError('');
      setEditOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, channel, currentUser, setSearchParams]);

  function openEditProfile() {
    if (!channel) return;
    setEditDisplayName(channel.displayName);
    setEditUsername(channel.username);
    setEditDescription(channel.channelDescription || '');
    setProfileError('');
    setEditOpen(true);
  }

  function openEditVideo(video: ChannelVideo) {
    setEditingVideo(video);
    setVideoTitleInput(video.title);
    setVideoDescInput(video.description || '');
    setVideoEditError('');
  }

  async function handleSaveVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!editingVideo) return;
    const cleanTitle = videoTitleInput.trim();
    if (!cleanTitle) {
      setVideoEditError('Video title is required.');
      return;
    }
    setSavingVideo(true);
    setVideoEditError('');
    try {
      const { data } = await api.patch(`/videos/${editingVideo._id}`, {
        title: cleanTitle,
        description: videoDescInput.trim(),
      });
      setVideos((prev) =>
        prev.map((v) =>
          v._id === editingVideo._id
            ? { ...v, title: data.video.title, description: data.video.description }
            : v,
        ),
      );
      setEditingVideo(null);
    } catch (err: any) {
      setVideoEditError(
        err?.response?.data?.error?.message || 'Failed to update video.',
      );
    } finally {
      setSavingVideo(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!channel) return;

    const cleanName = editDisplayName.trim();
    const cleanUsername = editUsername.trim();
    const cleanDesc = editDescription.trim();

    if (!cleanName) {
      setProfileError('Channel name cannot be empty.');
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      setProfileError(
        'Username must be 3–30 characters (letters, numbers, underscores only).',
      );
      return;
    }

    setSavingProfile(true);
    setProfileError('');
    try {
      const { data } = await api.patch('/auth/profile', {
        displayName: cleanName,
        username: cleanUsername,
        channelDescription: cleanDesc,
      });

      const updatedUser = data.user;
      setChannel((prev) =>
        prev
          ? {
              ...prev,
              displayName: updatedUser.displayName,
              username: updatedUser.username,
              channelDescription: updatedUser.channelDescription,
              avatarUrl: updatedUser.avatarUrl,
            }
          : prev,
      );
      setUser(updatedUser);
      setEditOpen(false);

      if (updatedUser.username !== decodedName) {
        navigate(`/channel/${encodeURIComponent(updatedUser.username)}`, {
          replace: true,
        });
      }
    } catch (err: any) {
      setProfileError(
        err?.response?.data?.error?.message || 'Failed to update profile.',
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSubscribe() {
    if (!channel) return;
    if (!currentUser) {
      navigate('/login');
      return;
    }

    try {
      if (isSubscribed) {
        await api.delete(`/subscriptions/${channel._id}/subscribe`);
        setIsSubscribed(false);
        setSubscriberCount((prev) => Math.max(0, prev - 1));
      } else {
        await api.post(`/subscriptions/${channel._id}/subscribe`);
        setIsSubscribed(true);
        setSubscriberCount((prev) => prev + 1);
      }
    } catch {
      return;
    }
  }

  async function handleDeleteVideo(videoId: string) {
    if (!window.confirm('Are you sure you want to delete this video?')) return;
    try {
      await api.delete(`/videos/${videoId}`);
      setVideos((prev) => prev.filter((v) => v._id !== videoId));
    } catch {
      return;
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !channel) return;
    setUpdatingAvatar(true);
    try {
      const uploadRes = await api.post(
        `/uploads/local?filename=${encodeURIComponent(file.name)}`,
        file,
        {
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
        },
      );
      const avatarUrl = uploadRes.data.videoUrl;
      const { data } = await api.patch('/auth/avatar', { avatarUrl });
      setChannel((prev) => (prev ? { ...prev, avatarUrl: data.user.avatarUrl } : prev));
      setUser(data.user);
    } catch {
      return;
    } finally {
      setUpdatingAvatar(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 py-4">
        <div className="h-44 sm:h-56 rounded-2xl skeleton" />
        <div className="h-20 w-72 skeleton" />
      </div>
    );
  }

  if (notFound || !channel) {
    return (
      <div className="card p-12 text-center max-w-md mx-auto my-12 space-y-4">
        <h2 className="text-xl font-bold text-white">Channel not found</h2>
        <p className="text-white/60 text-sm">
          No channel exists for @{decodedName}.
        </p>
        <Link to="/" className="btn-primary inline-flex text-sm">
          Back to Home
        </Link>
      </div>
    );
  }

  const isOwnChannel = currentUser?._id === channel._id;
  const avatar =
    resolveMediaUrl(channel.avatarUrl) ||
    `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(channel.username)}`;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="h-44 sm:h-56 rounded-2xl bg-gradient-to-r from-brand-800/80 via-purple-900/60 to-surface-800 relative overflow-hidden border border-white/10 shadow-xl flex items-end p-6">
        <div className="absolute inset-0 bg-cover bg-center opacity-20 mix-blend-overlay" />
      </div>

      <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 px-4 sm:px-6 relative z-10 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative group shrink-0">
            <img
              src={avatar}
              alt={channel.displayName}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover ring-4 ring-surface-900 shadow-2xl bg-surface-800"
            />
            {isOwnChannel && (
              <>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={updatingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute inset-0 rounded-full bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-xs font-semibold text-white cursor-pointer"
                >
                  {updatingAvatar ? 'Saving...' : 'Change Photo'}
                </button>
              </>
            )}
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {channel.displayName}
            </h1>
            <p className="text-xs text-white/50">
              @{channel.username} • {formatViews(subscriberCount)} subscribers • {stats?.totalVideos ?? videos.length} videos
              {stats ? ` • ${formatViews(stats.totalViews)} total views • ${formatViews(stats.totalLikes)} likes` : ''}
            </p>
            <p className="text-xs text-white/70 max-w-xl line-clamp-2">
              {channel.channelDescription || 'Creator on StreamFlow.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!isOwnChannel && (
            <button
              onClick={handleSubscribe}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold shadow-md transition-all ${
                isSubscribed
                  ? 'bg-white/15 text-white hover:bg-white/20'
                  : 'bg-white text-surface-900 hover:bg-white/90'
              }`}
            >
              {isSubscribed ? 'Subscribed ✓' : 'Subscribe'}
            </button>
          )}
          {isOwnChannel && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={openEditProfile}
                className="btn-secondary h-9 px-4 rounded-full text-xs font-medium flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Edit Profile
              </button>
              <Link
                to="/upload"
                className="btn-primary h-9 px-4 rounded-full text-xs font-medium"
              >
                Upload Video
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="border-b border-white/10 pt-4">
        <div className="flex gap-6 text-sm font-medium">
          <span className="text-white border-b-2 border-brand-500 pb-3">Videos</span>
        </div>
      </div>

      {videos.length === 0 ? (
        <div className="card p-12 text-center max-w-md mx-auto space-y-4">
          <p className="text-white/60 text-sm">No videos uploaded yet.</p>
          {isOwnChannel && (
            <Link to="/upload" className="btn-primary inline-flex text-xs">
              Upload your first video
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
          {videos.map((video) => (
            <div key={video._id} className="group flex flex-col space-y-2.5">
              <Link
                to={`/watch/${video._id}`}
                className="relative aspect-video w-full rounded-xl overflow-hidden bg-surface-800 shadow-md block"
              >
                <img
                  src={
                    resolveMediaUrl(video.thumbnailUrl) ||
                    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'
                  }
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {video.durationSec ? (
                  <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-0.5 rounded text-[11px] font-semibold text-white">
                    {formatDuration(video.durationSec)}
                  </div>
                ) : null}
              </Link>
              <div className="flex items-start justify-between gap-2">
                <Link to={`/watch/${video._id}`} className="min-w-0 flex-1">
                  <h3 className="font-semibold text-sm leading-snug line-clamp-2 text-white group-hover:text-brand-400 transition-colors">
                    {video.title}
                  </h3>
                  <div className="text-xs text-white/40 flex items-center gap-1.5 mt-1">
                    <span>{formatViews(video.viewCount || 0)} views</span>
                    <span>•</span>
                    <span>{timeAgo(video.publishedAt || video.createdAt)}</span>
                  </div>
                </Link>
                {isOwnChannel && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditVideo(video)}
                      className="p-1.5 rounded-lg text-white/50 hover:text-brand-400 hover:bg-white/10 transition-colors"
                      title="Edit video"
                      aria-label="Edit video"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteVideo(video._id)}
                      className="p-1.5 rounded-lg text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Delete video"
                      aria-label="Delete video"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => !savingProfile && setEditOpen(false)}
        >
          <div
            className="card w-full max-w-md p-6 space-y-5 border border-white/15 shadow-2xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Edit Profile & Channel</h2>
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => setEditOpen(false)}
                className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={avatar}
                alt={channel.displayName}
                className="w-16 h-16 rounded-full object-cover ring-2 ring-brand-500/40 bg-surface-800 shrink-0"
              />
              <div>
                <button
                  type="button"
                  disabled={updatingAvatar || savingProfile}
                  onClick={() => avatarInputRef.current?.click()}
                  className="btn-secondary h-8 px-3 rounded-full text-xs font-medium"
                >
                  {updatingAvatar ? 'Uploading photo...' : 'Change Profile Photo'}
                </button>
                <p className="text-[11px] text-white/45 mt-1">
                  JPG, PNG or WebP image
                </p>
              </div>
            </div>

            {profileError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {profileError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Channel Name
                </label>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  maxLength={50}
                  required
                  placeholder="Your channel name"
                  className="input w-full text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Username (@handle)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 text-sm">
                    @
                  </span>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    maxLength={30}
                    required
                    placeholder="channel_handle"
                    className="input w-full text-sm pl-8"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-white/75">
                    Channel Bio / Description
                  </label>
                  <span className="text-[11px] text-white/40">
                    {editDescription.length}/500
                  </span>
                </div>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Tell viewers about your channel..."
                  className="input w-full text-sm resize-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={() => setEditOpen(false)}
                  className="btn-secondary h-9 px-4 rounded-full text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="btn-primary h-9 px-5 rounded-full text-xs font-semibold"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => !savingVideo && setEditingVideo(null)}
        >
          <div
            className="card w-full max-w-md p-6 space-y-5 border border-white/15 shadow-2xl animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Edit Video</h2>
              <button
                type="button"
                disabled={savingVideo}
                onClick={() => setEditingVideo(null)}
                className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {videoEditError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                {videoEditError}
              </div>
            )}

            <form onSubmit={handleSaveVideo} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Video Title
                </label>
                <input
                  type="text"
                  value={videoTitleInput}
                  onChange={(e) => setVideoTitleInput(e.target.value)}
                  maxLength={200}
                  required
                  className="input w-full text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Description
                </label>
                <textarea
                  value={videoDescInput}
                  onChange={(e) => setVideoDescInput(e.target.value)}
                  maxLength={5000}
                  rows={4}
                  className="input w-full text-sm resize-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingVideo}
                  onClick={() => setEditingVideo(null)}
                  className="btn-secondary h-9 px-4 rounded-full text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVideo}
                  className="btn-primary h-9 px-5 rounded-full text-xs font-semibold"
                >
                  {savingVideo ? 'Saving...' : 'Save Video'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
