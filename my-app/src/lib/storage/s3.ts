import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const DEFAULT_NEON_BUCKET = process.env.NEON_STORAGE_BUCKET || 'uploads';

export function isNeonStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_ENDPOINT_URL_S3
  );
}

let cachedClient: S3Client | null = null;

export function getNeonS3Client(): S3Client {
  if (!isNeonStorageConfigured()) {
    throw new Error('Neon Object Storage credentials (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3) are not configured.');
  }
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: process.env.AWS_REGION || 'us-east-2',
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true, // Required by Neon Object Storage
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });
  }
  return cachedClient;
}

export async function uploadObjectToNeonStorage(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  bucket?: string;
}): Promise<{ bucket: string; key: string }> {
  const bucket = params.bucket || DEFAULT_NEON_BUCKET;
  const s3 = getNeonS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  );
  return { bucket, key: params.key };
}

export async function downloadObjectFromNeonStorage(params: {
  key: string;
  bucket?: string;
}): Promise<{ bytes: Uint8Array; contentType?: string }> {
  const bucket = params.bucket || DEFAULT_NEON_BUCKET;
  const s3 = getNeonS3Client();
  const res = await s3.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: params.key,
    })
  );
  const bytes = await res.Body?.transformToByteArray();
  if (!bytes) {
    throw new Error('Object body was empty');
  }
  return { bytes, contentType: res.ContentType };
}

export async function getPresignedNeonStorageUrl(params: {
  key: string;
  expiresInSeconds?: number;
  bucket?: string;
}): Promise<string> {
  const bucket = params.bucket || DEFAULT_NEON_BUCKET;
  const s3 = getNeonS3Client();
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: params.key }),
    { expiresIn: params.expiresInSeconds ?? 3600 }
  );
}

export async function deleteObjectFromNeonStorage(params: {
  key: string;
  bucket?: string;
}): Promise<void> {
  const bucket = params.bucket || DEFAULT_NEON_BUCKET;
  const s3 = getNeonS3Client();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: params.key }));
}
