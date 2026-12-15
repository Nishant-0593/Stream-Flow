






export enum VideoStatus {
  UPLOADED = 'uploaded',
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
}

export enum VideoQuality {
  Q360 = '360p',
  Q480 = '480p',
  Q720 = '720p',
  Q1080 = '1080p',
}


export interface IRendition {
  quality: VideoQuality;
  
  url: string;
}


export interface IVideo {
  _id: string;
  title: string;
  description: string;
  
  userId: string;
  
  channelId: string;
  channelName: string;
  status: VideoStatus;
  
  rawKey: string;
  
  hlsMasterUrl?: string;
  
  thumbnailUrl?: string;
  
  renditions: IRendition[];
  
  durationSec?: number;
  viewCount: number;
  likeCount: number;
  
  publishedAt?: string;
  
  jobId?: string;
  
  failedReason?: string;
  
  progress: number;
  fileSize?: number;
  mimeType?: string;
  createdAt: string;
  updatedAt: string;
}






export interface IUser {
  _id: string;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  channelDescription?: string;
  subscriberCount: number;
  createdAt: string;
  updatedAt: string;
}


export interface IUserWithPassword extends IUser {
  password: string;
}






export interface ISubscription {
  _id: string;
  subscriberId: string;
  channelId: string;
  createdAt: string;
}





export interface IComment {
  _id: string;
  videoId: string;
  userId: string;
  displayName: string;
  avatarUrl?: string;
  text: string;
  likeCount: number;
  
  parentId?: string;
  createdAt: string;
  updatedAt: string;
}





export interface IWatchHistory {
  _id: string;
  userId: string;
  videoId: string;
  
  watchedSec: number;
  
  watchedAt: string;
}





export interface IPlaylistItem {
  videoId: string;
  addedAt: string;
}

export interface IPlaylist {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  visibility: 'public' | 'private';
  items: IPlaylistItem[];
  createdAt: string;
  updatedAt: string;
}






export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}


export interface PaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}






export interface UploadPart {
  partNumber: number;
  presignedUrl: string;
}


export interface InitiateUploadResponse {
  videoId: string;
  uploadId: string;
  key: string;
  parts: UploadPart[];
}


export interface CompleteUploadPart {
  partNumber: number;
  etag: string;
}





export interface LoginResponse {
  user: IUser;
  accessToken: string;
}






export interface TranscodeJobData {
  videoId: string;
  rawKey: string;
  userId: string;
}


export interface TranscodeJobProgress {
  stage: 'downloading' | 'probing' | 'transcoding' | 'uploading' | 'complete';
  percent: number;
  quality?: string;
}
