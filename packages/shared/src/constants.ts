






export const S3_PREFIXES = {
  RAW: 'raw',
  HLS: 'hls',
  THUMBNAILS: 'thumbnails',
} as const;





export const UPLOAD = {
  
  MIN_PART_SIZE: 5 * 1024 * 1024,
  
  DEFAULT_PART_SIZE: 10 * 1024 * 1024,
  
  MAX_FILE_SIZE: 5 * 1024 * 1024 * 1024,
  
  PRESIGN_EXPIRY: 3600,
} as const;





export const HLS = {
  
  SEGMENT_DURATION: 10,
  
  QUALITIES: {
    '360p': { width: 640, height: 360, bitrate: '800k', audioBitrate: '96k' },
    '480p': { width: 854, height: 480, bitrate: '1400k', audioBitrate: '128k' },
    '720p': { width: 1280, height: 720, bitrate: '2800k', audioBitrate: '128k' },
    '1080p': { width: 1920, height: 1080, bitrate: '5000k', audioBitrate: '192k' },
  },
} as const;





export const QUEUES = {
  TRANSCODE: 'transcode',
  VIEW_FLUSH: 'view-flush',
} as const;






export const REDIS_KEYS = {
  
  VIEW_DEDUP: (videoId: string) => `views:dedup:${videoId}`,
  
  VIEW_COUNT: (videoId: string) => `views:count:${videoId}`,
  
  VIEW_DEDUP_TTL: 86_400,
  
  VIEW_COUNT_PREFIX: 'views:count:',
} as const;





export const JWT_DEFAULTS = {
  ACCESS_EXPIRES_IN: '15m',
  REFRESH_EXPIRES_IN: '7d',
} as const;
