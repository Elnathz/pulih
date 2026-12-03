import {
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const DEFAULT_PRIVATE_BUCKET = 'pulih-private-uploads';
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

export function readStorageConfig(env: NodeJS.ProcessEnv): StorageConfig | null {
  const rawUrl = env.SUPABASE_URL?.trim() ?? '';
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '';
  const bucket = (env.STORAGE_PRIVATE_BUCKET?.trim() || DEFAULT_PRIVATE_BUCKET);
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

  private getBucketClient(): { client: SupabaseClient; bucket: string } {
    const config = readStorageConfig(process.env);
    if (!config) {
      throw new ServiceUnavailableException();
    }
    const cacheId = `${config.supabaseUrl}|${config.bucket}`;
    if (!this.cachedClient || this.cachedKey !== cacheId) {
      this.cachedClient = createClient(config.supabaseUrl, config.serviceRoleKey, {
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
      });
      this.cachedKey = cacheId;
    }
    return { client: this.cachedClient, bucket: config.bucket };
  }

  async createSignedUploadUrl(objectKey: string): Promise<SignedUploadTicket> {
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
  }

  async createSignedDownloadUrl(
    objectKey: string,
    ttlSeconds: number = MAX_SIGNED_DOWNLOAD_TTL_SECONDS,
  ): Promise<SignedDownloadTicket> {
    const clampedTtl = Math.max(
      1,
      Math.min(MAX_SIGNED_DOWNLOAD_TTL_SECONDS, Math.trunc(ttlSeconds)),
    );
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
  }

  async assertObjectExists(objectKey: string): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }
    const { client, bucket } = this.getBucketClient();
    const { data, error } = await client.storage.from(bucket).exists(objectKey);
    if (error) {
      throw new ServiceUnavailableException();
    }
    if (!data) {
      throw new UnprocessableEntityException();
    }
  }
}
