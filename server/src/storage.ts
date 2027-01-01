// Neon Object Storage (S3-compatible, path-style) without the AWS SDK.
import { AwsClient } from 'aws4fetch';
import { env } from './env';

/** Buckets the app uses. Each object key starts with the owner's user id. */
export const BUCKETS = ['avatars', 'face-stickers', 'reminder-tones'] as const;
export type Bucket = (typeof BUCKETS)[number];

export const isBucket = (b: unknown): b is Bucket => typeof b === 'string' && (BUCKETS as readonly string[]).includes(b);

/** Same rule as the old Supabase policies: the first folder must be the caller's id. */
export function ownsPath(userId: string, path: unknown): path is string {
  if (typeof path !== 'string' || path.length > 512) return false;
  const parts = path.split('/');
  return parts.length >= 2 && parts[0] === userId && parts.every((p) => p !== '' && p !== '.' && p !== '..');
}

let client: AwsClient | null = null;
const s3 = () =>
  (client ??= new AwsClient({
    accessKeyId: env.s3AccessKey(),
    secretAccessKey: env.s3SecretKey(),
    service: 's3',
    region: env.s3Region(),
  }));

const objectUrl = (bucket: Bucket, key: string) =>
  `${env.s3Endpoint()}/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;

export async function putObject(bucket: Bucket, key: string, body: Uint8Array, contentType: string) {
  const res = await s3().fetch(objectUrl(bucket, key), {
    method: 'PUT',
    body: body as unknown as BodyInit,
    headers: { 'content-type': contentType, 'cache-control': 'private, max-age=31536000' },
  });
  if (!res.ok) throw new Error(`Storage upload failed [${res.status}]: ${await res.text()}`);
}

export async function deleteObject(bucket: Bucket, key: string) {
  const res = await s3().fetch(objectUrl(bucket, key), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) throw new Error(`Storage delete failed [${res.status}]`);
}

/** Presigned GET URL, valid for at most 7 days (the S3 limit). */
export async function signedUrl(bucket: Bucket, key: string, expiresIn: number): Promise<string> {
  const url = new URL(objectUrl(bucket, key));
  url.searchParams.set('X-Amz-Expires', String(Math.max(1, Math.min(Math.floor(expiresIn), 604800))));
  const signed = await s3().sign(url.toString(), { method: 'GET', aws: { signQuery: true } });
  // Same signed path and query, served through the app's domain (the rewrite restores the host).
  return env.publicFilesUrl() + signed.url.slice(env.s3Endpoint().length);
}
