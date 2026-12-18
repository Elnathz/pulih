import {
  HttpException,
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { extensionMatchesMime } from './karya-rules.js';

export const DEFAULT_PRIVATE_BUCKET = 'pulih-private-uploads';
// Advisory UI hint only; Supabase Storage enforces the actual upload token TTL.
export const SIGNED_UPLOAD_TTL_SECONDS = 120;
export const MAX_SIGNED_DOWNLOAD_TTL_SECONDS = 300;

const bucketNamePattern = /^[a-z0-9][a-z0-9._-]{1,62}$/;

interface StorageConfig {
  supabaseUrl: string;
  serviceRoleKey: string;
  bucket: string;
}

export interface SignedUploadTicket {
  objectKey: string;
  uploadUrl: string;
  token: string;
  expiresInSeconds: number;
}

export interface SignedDownloadTicket {
  objectKey: string;
  downloadUrl: string;
  expiresInSeconds: number;
}

export interface ObjectValidationOptions {
  maxBytes: number;
  allowedMimes: ReadonlySet<string>;
  expectedMime?: string;
}

export interface VerifiedStorageObject {
  sizeBytes: number;
  mime: string;
}

function isObjectNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as {
    code?: unknown;
    status?: unknown;
    statusCode?: unknown;
  };
  if (candidate.code === 'NoSuchKey') return true;
  const status =
    typeof candidate.status === 'number'
      ? candidate.status
      : typeof candidate.statusCode === 'string'
        ? Number(candidate.statusCode)
        : typeof candidate.statusCode === 'number'
          ? candidate.statusCode
          : null;
  return status === 404 && candidate.code === undefined;
}

export function readStorageConfig(
  env: NodeJS.ProcessEnv,
): StorageConfig | null {
  const rawUrl = env.SUPABASE_URL?.trim() ?? '';
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  const bucket = env.STORAGE_PRIVATE_BUCKET?.trim() || DEFAULT_PRIVATE_BUCKET;
  if (!rawUrl || !serviceRoleKey || !bucketNamePattern.test(bucket)) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol !== 'https:' ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      parsed.pathname !== '/'
    ) {
      return null;
    }
    return {
      supabaseUrl: parsed.origin,
      serviceRoleKey,
      bucket,
    };
  } catch {
    return null;
  }
}

@Injectable()
export class StorageService {
  private cachedClient: SupabaseClient | null = null;
  private cachedKey: string | null = null;

  isConfigured(): boolean {
    return readStorageConfig(process.env) !== null;
  }

  protected getBucketClient(): { client: SupabaseClient; bucket: string } {
    const config = readStorageConfig(process.env);
    if (!config) {
      throw new ServiceUnavailableException();
    }
    const cacheId = `${config.supabaseUrl}|${config.bucket}`;
    if (!this.cachedClient || this.cachedKey !== cacheId) {
      this.cachedClient = createClient(
        config.supabaseUrl,
        config.serviceRoleKey,
        {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false,
          },
          global: {
            fetch: (input, init) =>
              fetch(input, {
                ...init,
                signal: init?.signal
                  ? AbortSignal.any([init.signal, AbortSignal.timeout(8000)])
                  : AbortSignal.timeout(8000),
              }),
          },
        },
      );
      this.cachedKey = cacheId;
    }
    return { client: this.cachedClient, bucket: config.bucket };
  }

  async createSignedUploadUrl(objectKey: string): Promise<SignedUploadTicket> {
    try {
      const { client, bucket } = this.getBucketClient();
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUploadUrl(objectKey);
      if (error || !data?.signedUrl || !data.token) {
        throw new ServiceUnavailableException();
      }
      return {
        objectKey,
        uploadUrl: data.signedUrl,
        token: data.token,
        expiresInSeconds: SIGNED_UPLOAD_TTL_SECONDS,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }

  async createSignedDownloadUrl(
    objectKey: string,
    ttlSeconds: number = MAX_SIGNED_DOWNLOAD_TTL_SECONDS,
  ): Promise<SignedDownloadTicket> {
    const clampedTtl = Math.max(
      1,
      Math.min(MAX_SIGNED_DOWNLOAD_TTL_SECONDS, Math.trunc(ttlSeconds)),
    );
    try {
      const { client, bucket } = this.getBucketClient();
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUrl(objectKey, clampedTtl);
      if (error || !data?.signedUrl) {
        throw new ServiceUnavailableException();
      }
      return {
        objectKey,
        downloadUrl: data.signedUrl,
        expiresInSeconds: clampedTtl,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }

  async storeKaryaImage(
    objectKey: string,
    bytes: Buffer,
    mime: string,
  ): Promise<void> {
    try {
      const { client, bucket } = this.getBucketClient();
      const { error } = await client.storage
        .from(bucket)
        .upload(objectKey, bytes, {
          contentType: mime,
          upsert: false,
          cacheControl: '0',
        });
      if (error) throw new ServiceUnavailableException();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }

  async removePrivateObject(objectKey: string): Promise<void> {
    try {
      const { client, bucket } = this.getBucketClient();
      const { error } = await client.storage.from(bucket).remove([objectKey]);
      if (error && !isObjectNotFoundError(error)) {
        throw new ServiceUnavailableException();
      }
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }

  async assertObjectValid(
    objectKey: string,
    options: ObjectValidationOptions,
  ): Promise<VerifiedStorageObject> {
    try {
      const { client, bucket } = this.getBucketClient();
      const { data, error } = await client.storage.from(bucket).info(objectKey);
      if (error) {
        if (isObjectNotFoundError(error)) {
          throw new UnprocessableEntityException();
        }
        throw new ServiceUnavailableException();
      }
      if (!data) {
        throw new UnprocessableEntityException();
      }

      const rawSize =
        typeof data.size === 'number' ? data.size : data.metadata?.size;
      if (
        typeof rawSize !== 'number' ||
        !Number.isInteger(rawSize) ||
        rawSize < 1 ||
        rawSize > options.maxBytes
      ) {
        throw new UnprocessableEntityException();
      }

      const rawMime =
        typeof data.contentType === 'string' &&
        data.contentType.trim().length > 0
          ? data.contentType
          : typeof data.metadata?.mimetype === 'string'
            ? data.metadata.mimetype
            : '';
      const mime = rawMime.split(';')[0]?.trim().toLowerCase() ?? '';
      if (
        !options.allowedMimes.has(mime) ||
        (options.expectedMime !== undefined && mime !== options.expectedMime) ||
        !extensionMatchesMime(objectKey, mime)
      ) {
        throw new UnprocessableEntityException();
      }

      return { sizeBytes: rawSize, mime };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }
}
