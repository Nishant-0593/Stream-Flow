

import {
  CreateMultipartUploadCommand,
  ListPartsCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, S3_BUCKET } from '../config/s3.js';
import { transcodeQueue } from '../config/queue.js';
import { Video } from '../models/Video.js';
import { User } from '../models/User.js';
import {
  S3_PREFIXES,
  UPLOAD,
  VideoStatus,
  type InitiateUploadInput,
  type CompleteUploadInput,
  type TranscodeJobData,
  type UploadPart,
} from '@streamvault/shared';
import { NotFoundError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';


export async function initiateUpload(
  userId: string,
  input: InitiateUploadInput,
) {
  
  const user = await User.findById(userId);
  if (!user) throw new NotFoundError('User');

  
  
  const video = await Video.create({
    title: input.title,
    description: input.description,
    userId,
    channelName: user.displayName,
    status: VideoStatus.UPLOADED,
    rawKey: '', 
    fileSize: input.fileSize,
    mimeType: input.mimeType,
  });

  const key = `${S3_PREFIXES.RAW}/${video._id}/${input.filename}`;
  video.rawKey = key;
  await video.save();

  
  const createCmd = new CreateMultipartUploadCommand({
    Bucket: S3_BUCKET,
    Key: key,
    ContentType: input.mimeType,
  });
  const { UploadId } = await s3Client.send(createCmd);
  video.uploadId = UploadId;
  await video.save();

  if (!UploadId) {
    throw new Error('Failed to initiate multipart upload — no UploadId returned');
  }

  
  const partSize = UPLOAD.DEFAULT_PART_SIZE;
  const numParts = Math.ceil(input.fileSize / partSize);

  
  const parts: UploadPart[] = await Promise.all(
    Array.from({ length: numParts }, async (_, i) => {
      const partNumber = i + 1;
      const cmd = new UploadPartCommand({
        Bucket: S3_BUCKET,
        Key: key,
        UploadId,
        PartNumber: partNumber,
      });
      const presignedUrl = await getSignedUrl(s3Client, cmd, {
        expiresIn: UPLOAD.PRESIGN_EXPIRY,
      });
      return { partNumber, presignedUrl };
    }),
  );

  logger.info(
    { videoId: video._id, numParts, uploadId: UploadId },
    'Multipart upload initiated',
  );

  return {
    videoId: video._id.toString(),
    uploadId: UploadId,
    key,
    parts,
  };
}


export async function completeUpload(
  videoId: string,
  userId: string,
  input: CompleteUploadInput,
) {
  const video = await Video.findOne({ _id: videoId, userId });
  if (!video) throw new NotFoundError('Video');

  
  const completeCmd = new CompleteMultipartUploadCommand({
    Bucket: S3_BUCKET,
    Key: input.key,
    UploadId: input.uploadId,
    MultipartUpload: {
      Parts: input.parts.map((p) => ({
        PartNumber: p.partNumber,
        ETag: p.etag,
      })),
    },
  });

  await s3Client.send(completeCmd);

  
  video.status = VideoStatus.PROCESSING;
  await video.save();

  
  const jobData: TranscodeJobData = {
    videoId: video._id.toString(),
    rawKey: video.rawKey,
    userId,
  };

  const job = await transcodeQueue.add('transcode', jobData, {
    jobId: `transcode-${video._id}`, 
  });

  
  video.jobId = job.id;
  await video.save();

  logger.info({ videoId, jobId: job.id }, 'Transcode job enqueued');

  return video.toJSON();
}


export async function abortUpload(
  videoId: string,
  userId: string,
  uploadId: string,
  key: string,
) {
  const video = await Video.findOne({ _id: videoId, userId });
  if (!video) throw new NotFoundError('Video');

  await s3Client.send(
    new AbortMultipartUploadCommand({
      Bucket: S3_BUCKET,
      Key: key,
      UploadId: uploadId,
    }),
  );

  
  await Video.findByIdAndDelete(videoId);

  logger.info({ videoId }, 'Upload aborted and cleaned up');
}


export async function listParts(videoId: string, userId: string) {
  const video = await Video.findOne({ _id: videoId, userId });
  if (!video) throw new NotFoundError('Video');
  if (!video.uploadId) throw new Error('Upload not initialized');

  const listCmd = new ListPartsCommand({
    Bucket: S3_BUCKET,
    Key: video.rawKey,
    UploadId: video.uploadId,
  });
  const response = await s3Client.send(listCmd);
  const parts = (response.Parts ?? []).map((p) => ({
    partNumber: p.PartNumber,
    etag: p.ETag,
  }));
  return parts;
}

