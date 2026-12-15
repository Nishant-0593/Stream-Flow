import { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../stores/authStore';

const PRESET_THUMBNAILS = [
  'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
];

export default function UploadPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'file' | 'url'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState(PRESET_THUMBNAILS[0]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  if (!user) {
    return (
      <div className="card p-10 text-center max-w-md mx-auto my-12 space-y-4">
        <h2 className="text-xl font-bold text-white">Sign in required</h2>
        <p className="text-white/60 text-sm">
          Sign in to your account to upload videos to your channel.
        </p>
        <Link to="/login" className="btn-primary inline-flex text-sm">
          Sign In
        </Link>
      </div>
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setError('');
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    if (mode === 'file' && !selectedFile) {
      setError('Please select a video file from your device.');
      return;
    }
    if (mode === 'url' && !videoUrl.trim()) {
      setError('Please enter a video URL.');
      return;
    }

    setUploading(true);
    setProgress(0);
    setError('');

    try {
      let finalVideoUrl = videoUrl.trim();

      if (mode === 'file' && selectedFile) {
        const uploadRes = await api.post(
          `/uploads/local?filename=${encodeURIComponent(selectedFile.name)}`,
          selectedFile,
          {
            headers: {
              'Content-Type': selectedFile.type || 'application/octet-stream',
            },
            onUploadProgress: (evt) => {
              if (evt.total) {
                setProgress(Math.round((evt.loaded * 100) / evt.total));
              }
            },
          },
        );
        finalVideoUrl = uploadRes.data.videoUrl;
      }

      const { data } = await api.post('/videos', {
        title: title.trim(),
        description: description.trim(),
        videoUrl: finalVideoUrl,
        thumbnailUrl,
        durationSec: 0,
      });

      navigate(`/watch/${data.video._id}`);
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to upload video.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="animate-fade-in max-w-2xl mx-auto py-4">
      <div className="card p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Upload Video</h1>
          <p className="text-white/50 text-sm mt-1">
            Select a video from your device or paste a direct video URL.
          </p>
        </div>

        <div className="flex gap-2 p-1 rounded-xl bg-white/5 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('file');
              setError('');
            }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === 'file' ? 'bg-brand-600 text-white' : 'text-white/70 hover:text-white'
            }`}
          >
            Upload from Device
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('url');
              setError('');
            }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === 'url' ? 'bg-brand-600 text-white' : 'text-white/70 hover:text-white'
            }`}
          >
            Video URL
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {mode === 'file' ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/15 hover:border-brand-500/60 rounded-xl p-8 text-center cursor-pointer transition-colors bg-white/5 hover:bg-white/[0.07] space-y-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-full bg-brand-500/15 text-brand-400 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              {selectedFile ? (
                <div>
                  <p className="text-sm font-semibold text-white">{selectedFile.name}</p>
                  <p className="text-xs text-white/50 mt-1">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB — Click to change file
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium text-white">
                    Click to select a video from your device
                  </p>
                  <p className="text-xs text-white/50 mt-1">MP4, WebM, MOV, MKV</p>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-white/80 mb-1" htmlFor="vid-url">
                Video URL (MP4 / WebM) *
              </label>
              <input
                id="vid-url"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
                className="input text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-white/80 mb-1" htmlFor="vid-title">
              Title *
            </label>
            <input
              id="vid-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter video title"
              className="input text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white/80 mb-1">
              Thumbnail Presets
            </label>
            <div className="flex gap-2">
              {PRESET_THUMBNAILS.map((thumb, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setThumbnailUrl(thumb)}
                  className={`w-14 h-10 rounded-lg overflow-hidden border-2 transition-all ${
                    thumbnailUrl === thumb ? 'border-brand-500 scale-105' : 'border-white/10 opacity-70'
                  }`}
                >
                  <img src={thumb} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-white/80 mb-1" htmlFor="vid-desc">
              Description
            </label>
            <textarea
              id="vid-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell viewers about your video..."
              className="input text-sm resize-none"
            />
          </div>

          {uploading && mode === 'file' && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-white/70">
                <span>Uploading video...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-brand-500 h-full rounded-full transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={
              uploading ||
              !title.trim() ||
              (mode === 'file' && !selectedFile) ||
              (mode === 'url' && !videoUrl.trim())
            }
            className="btn-primary w-full justify-center h-11 text-sm font-semibold shadow-lg shadow-brand-600/30"
          >
            {uploading ? 'Uploading...' : 'Upload & Publish'}
          </button>
        </form>
      </div>
    </div>
  );
}
