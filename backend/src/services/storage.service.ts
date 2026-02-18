import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

import { env } from '../config/env';
import { s3Client } from '../config/s3';

const MIME_EXTENSION_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

export const isSupportedImageMimeType = (mimeType: string): boolean =>
  Object.keys(MIME_EXTENSION_MAP).includes(mimeType);

export const buildObjectKey = (uid: string, boardId: string, mimeType: string): string => {
  const extension = MIME_EXTENSION_MAP[mimeType] ?? 'jpg';
  return `users/${uid}/boards/${boardId}/${randomUUID()}.${extension}`;
};

export const generateUploadPresignedUrl = async (input: {
  uid: string;
  boardId: string;
  mimeType: string;
}): Promise<{ key: string; uploadUrl: string; expiresIn: number }> => {
  const key = buildObjectKey(input.uid, input.boardId, input.mimeType);

  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET_NAME,
    Key: key,
    ContentType: input.mimeType
  });

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: env.PRESIGNED_URL_EXPIRES_SECONDS
  });

  return {
    key,
    uploadUrl,
    expiresIn: env.PRESIGNED_URL_EXPIRES_SECONDS
  };
};

export const generateDownloadPresignedUrl = async (key: string): Promise<{ downloadUrl: string; expiresIn: number }> => {
  const command = new GetObjectCommand({
    Bucket: env.S3_BUCKET_NAME,
    Key: key
  });

  const downloadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: env.PRESIGNED_URL_EXPIRES_SECONDS
  });

  return {
    downloadUrl,
    expiresIn: env.PRESIGNED_URL_EXPIRES_SECONDS
  };
};

export const keyBelongsToUser = (key: string, uid: string): boolean => key.startsWith(`users/${uid}/`);

export const deleteObjectByKey = async (key: string): Promise<void> => {
  const command = new DeleteObjectCommand({
    Bucket: env.S3_BUCKET_NAME,
    Key: key
  });

  await s3Client.send(command);
};
