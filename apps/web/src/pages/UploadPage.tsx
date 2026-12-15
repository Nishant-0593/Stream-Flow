import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuthStore } from '../stores/authStore';

const PRESET_THUMBNAILS = [
  'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
];

interface CapturedFrame {
  blob: Blob;
  previewUrl: string;
}

async function captureFramesFromVideo(
  file: File,
  count = 3,
): Promise<{ frames: CapturedFrame[]; durationSec: number }> {
  const videoUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = videoUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('Metadata timeout')), 8000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('Video cannot be decoded in browser'));
      };
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const durationSec = Math.round(duration);
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const maxWidth = 1280;
    const scale = width > maxWidth ? maxWidth / width : 1;

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { frames: [], durationSec };
    }

    const timestamps: number[] = [];
    for (let i = 0; i < count; i++) {
      if (duration <= 0.5) {
        timestamps.push(0);
      } else {
        const segmentStart = 0.1 + (i / count) * 0.75;
        const segmentSpan = 0.75 / count;
        const ratio = segmentStart + Math.random() * segmentSpan;
        timestamps.push(Math.min(duration - 0.1, Math.max(0.1, duration * ratio)));
      }
    }

    const frames: CapturedFrame[] = [];
    for (const time of timestamps) {
      await new Promise<void>((resolve) => {
        const seekTimer = window.setTimeout(() => resolve(), 3000);
        video.onseeked = () => {
          window.clearTimeout(seekTimer);
          resolve();
        };
        video.currentTime = time;
      });

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85),
      );
      if (blob) {
        frames.push({ blob, previewUrl: URL.createObjectURL(blob) });
      }
    }

    return { frames, durationSec };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(videoUrl);
  }
}

export default function UploadPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [mode, setMode] = useState<'file' | 'url'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoDurationSec, setVideoDurationSec] = useState(0);
  const [videoUrl, setVideoUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [capturedFrames, setCapturedFrames] = useState<CapturedFrame[]>([]);
  const [capturingFrames, setCapturingFrames] = useState(false);
  const [customThumb, setCustomThumb] = useState<CapturedFrame | null>(null);
  const [thumbnailMode, setThumbnailMode] = useState<'video' | 'custom' | 'preset'>('preset');
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0);
  const [presetThumbUrl, setPresetThumbUrl] = useState(PRESET_THUMBNAILS[0]);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, []);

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

  function trackObjectUrl(url: string) {
    objectUrlsRef.current.push(url);
  }

  async function generateVideoFrames(file: File) {
    setCapturingFrames(true);
    try {
      const { frames, durationSec } = await captureFramesFromVideo(file, 3);
      setVideoDurationSec(durationSec);
      if (frames.length > 0) {
        frames.forEach((f) => trackObjectUrl(f.previewUrl));
        setCapturedFrames(frames);
        const randomIndex = Math.floor(Math.random() * frames.length);
        setSelectedFrameIdx(randomIndex);
        setThumbnailMode('video');
      } else {
        setCapturedFrames([]);
        setThumbnailMode('preset');
      }
    } catch {
      setCapturedFrames([]);
      setThumbnailMode('preset');
    } finally {
      setCapturingFrames(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setError('');
    setCustomThumb(null);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    void generateVideoFrames(file);
  }

  function handleCustomThumbChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    trackObjectUrl(previewUrl);
    setCustomThumb({ blob: file, previewUrl });
    setThumbnailMode('custom');
  }

  const activeThumbnailPreview =
    thumbnailMode === 'custom' && customThumb
      ? customThumb.previewUrl
      : thumbnailMode === 'video' && capturedFrames[selectedFrameIdx]
        ? capturedFrames[selectedFrameIdx].previewUrl
        : presetThumbUrl;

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
      let finalThumbnailUrl = presetThumbUrl;

      const thumbBlobToUpload =
        thumbnailMode === 'custom' && customThumb
          ? customThumb.blob
          : thumbnailMode === 'video' && capturedFrames[selectedFrameIdx]
            ? capturedFrames[selectedFrameIdx].blob
            : null;

      if (thumbBlobToUpload) {
        const thumbName =
          thumbBlobToUpload instanceof File && thumbBlobToUpload.name
            ? thumbBlobToUpload.name
            : 'thumbnail.jpg';
        const thumbRes = await api.post(
          `/uploads/local?filename=${encodeURIComponent(thumbName)}`,
          thumbBlobToUpload,
          {
            headers: {
              'Content-Type': thumbBlobToUpload.type || 'image/jpeg',
            },
          },
        );
        finalThumbnailUrl = thumbRes.data.videoUrl;
      }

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
        thumbnailUrl: finalThumbnailUrl,
        durationSec: mode === 'file' ? videoDurationSec : 0,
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
              if (thumbnailMode === 'video') setThumbnailMode('preset');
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

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-sm font-medium text-white/80">
                Thumbnail
              </label>
              <span className="text-[11px] text-white/50">
                {thumbnailMode === 'video'
                  ? 'Auto-picked random frame from video'
                  : thumbnailMode === 'custom'
                    ? 'Custom image selected'
                    : 'Preset thumbnail'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="relative aspect-video w-full sm:w-52 rounded-xl overflow-hidden bg-surface-800 border border-white/15 shrink-0">
                <img
                  src={activeThumbnailPreview}
                  alt="Thumbnail preview"
                  className="w-full h-full object-cover"
                />
                {capturingFrames && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-xs text-white/80">
                    Picking frame...
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-3 w-full">
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCustomThumbChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => thumbInputRef.current?.click()}
                    className="btn-secondary h-8 px-3 rounded-lg text-xs font-medium"
                  >
                    Upload Custom Image
                  </button>
                  {mode === 'file' && selectedFile && (
                    <button
                      type="button"
                      disabled={capturingFrames}
                      onClick={() => void generateVideoFrames(selectedFile)}
                      className="btn-secondary h-8 px-3 rounded-lg text-xs font-medium"
                    >
                      {capturingFrames ? 'Capturing...' : 'Pick Random Frame'}
                    </button>
                  )}
                </div>

                {mode === 'file' && capturedFrames.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-white/50">Frames from your video:</p>
                    <div className="flex gap-2 flex-wrap">
                      {capturedFrames.map((frame, idx) => (
                        <button
                          type="button"
                          key={frame.previewUrl}
                          onClick={() => {
                            setSelectedFrameIdx(idx);
                            setThumbnailMode('video');
                          }}
                          className={`w-16 h-10 rounded-lg overflow-hidden border-2 transition-all ${
                            thumbnailMode === 'video' && selectedFrameIdx === idx
                              ? 'border-brand-500 scale-105'
                              : 'border-white/10 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img src={frame.previewUrl} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-[11px] text-white/50">Or choose a preset:</p>
                  <div className="flex gap-2 flex-wrap">
                    {PRESET_THUMBNAILS.map((thumb, idx) => (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => {
                          setPresetThumbUrl(thumb);
                          setThumbnailMode('preset');
                        }}
                        className={`w-14 h-9 rounded-lg overflow-hidden border-2 transition-all ${
                          thumbnailMode === 'preset' && presetThumbUrl === thumb
                            ? 'border-brand-500 scale-105'
                            : 'border-white/10 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={thumb} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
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
