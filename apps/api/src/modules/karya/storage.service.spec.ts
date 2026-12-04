import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import {
  ALLOWED_PAYMENT_PROOF_MIMES,
  ALLOWED_SUBMISSION_MIMES,
  MAX_PAYMENT_PROOF_BYTES,
  MAX_SUBMISSION_FILE_BYTES,
} from './karya-rules.js';
import {
  DEFAULT_PRIVATE_BUCKET,
  readStorageConfig,
  StorageService,
} from './storage.service.js';

interface FakeBucketApi {
  createSignedUploadUrl: ReturnType<typeof vi.fn>;
  createSignedUrl: ReturnType<typeof vi.fn>;
  info: ReturnType<typeof vi.fn>;
}

class TestableStorageService extends StorageService {
  constructor(private readonly fakeBucket: FakeBucketApi) {
    super();
  }

  protected override getBucketClient(): {
    client: SupabaseClient;
    bucket: string;
  } {
    const client = {
      storage: {
        from: () => this.fakeBucket,
      },
    } as unknown as SupabaseClient;
    return { client, bucket: DEFAULT_PRIVATE_BUCKET };
  }
}

describe('StorageService config, object validation, and fail-closed boundary (WBS 4.4)', () => {
  it('parses valid HTTPS Supabase URL, service role key, and bucket name', () => {
    expect(
      readStorageConfig({
        SUPABASE_URL: 'https://demo.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test_key',
      }),
    ).toEqual({
      supabaseUrl: 'https://demo.supabase.co',
      serviceRoleKey: 'sb_secret_test_key',
      bucket: DEFAULT_PRIVATE_BUCKET,
    });

    expect(
      readStorageConfig({
        SUPABASE_URL: 'https://demo.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test_key',
        STORAGE_PRIVATE_BUCKET: 'pulih-custom-bucket',
      })?.bucket,
    ).toBe('pulih-custom-bucket');
  });

  it('rejects insecure URLs, missing keys, or invalid bucket names', () => {
    expect(readStorageConfig({})).toBeNull();
    expect(
      readStorageConfig({
        SUPABASE_URL: 'http://demo.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test_key',
      }),
    ).toBeNull();
    expect(
      readStorageConfig({
        SUPABASE_URL: 'https://demo.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test_key',
        STORAGE_PRIVATE_BUCKET: '../evil',
      }),
    ).toBeNull();
  });

  it('fails closed with 503 on signed URL generation and validation when unconfigured', async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    try {
      const storage = new StorageService();
      expect(storage.isConfigured()).toBe(false);
      await expect(
        storage.createSignedUploadUrl('karya/assignments/x/submissions/a.pdf'),
      ).rejects.toThrow(ServiceUnavailableException);
      await expect(
        storage.createSignedDownloadUrl(
          'karya/assignments/x/submissions/a.pdf',
        ),
      ).rejects.toThrow(ServiceUnavailableException);
      await expect(
        storage.assertObjectValid('karya/assignments/x/submissions/a.pdf', {
          maxBytes: MAX_SUBMISSION_FILE_BYTES,
          allowedMimes: ALLOWED_SUBMISSION_MIMES,
        }),
      ).rejects.toThrow(ServiceUnavailableException);
    } finally {
      if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
      if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    }
  });

  it('verifies real uploaded size and MIME via info() and rejects missing, oversized, or mismatched objects with 422', async () => {
    const fakeBucket: FakeBucketApi = {
      createSignedUploadUrl: vi.fn(),
      createSignedUrl: vi.fn(),
      info: vi.fn(),
    };
    const storage = new TestableStorageService(fakeBucket);

    // Valid payment proof under 5 MiB
    fakeBucket.info.mockResolvedValueOnce({
      data: { size: 512_000, contentType: 'image/png' },
      error: null,
    });
    await expect(
      storage.assertObjectValid('karya/assignments/x/payment-proof/1-bukti.png', {
        maxBytes: MAX_PAYMENT_PROOF_BYTES,
        allowedMimes: ALLOWED_PAYMENT_PROOF_MIMES,
      }),
    ).resolves.toEqual({ sizeBytes: 512_000, mime: 'image/png' });

    // Missing object (NoSuchKey / 404) -> 422 (never 503)
    fakeBucket.info.mockResolvedValueOnce({
      data: null,
      error: { code: 'NoSuchKey', status: 404, message: 'Object not found' },
    });
    await expect(
      storage.assertObjectValid('karya/assignments/x/payment-proof/missing.png', {
        maxBytes: MAX_PAYMENT_PROOF_BYTES,
        allowedMimes: ALLOWED_PAYMENT_PROOF_MIMES,
      }),
    ).rejects.toThrow(UnprocessableEntityException);

    // Oversized payment proof (> 5 MiB even if bucket allows 10 MiB) -> 422
    fakeBucket.info.mockResolvedValueOnce({
      data: { size: 9_000_000, contentType: 'image/png' },
      error: null,
    });
    await expect(
      storage.assertObjectValid('karya/assignments/x/payment-proof/big.png', {
        maxBytes: MAX_PAYMENT_PROOF_BYTES,
        allowedMimes: ALLOWED_PAYMENT_PROOF_MIMES,
      }),
    ).rejects.toThrow(UnprocessableEntityException);

    // MIME mismatch against file extension or declared MIME -> 422
    fakeBucket.info.mockResolvedValueOnce({
      data: { size: 1024, contentType: 'application/pdf' },
      error: null,
    });
    await expect(
      storage.assertObjectValid('karya/assignments/x/payment-proof/bukti.png', {
        maxBytes: MAX_PAYMENT_PROOF_BYTES,
        allowedMimes: ALLOWED_PAYMENT_PROOF_MIMES,
      }),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('maps unexpected transport, timeout, and bucket auth errors to 503 instead of 500', async () => {
    const fakeBucket: FakeBucketApi = {
      createSignedUploadUrl: vi
        .fn()
        .mockRejectedValue(new Error('network timeout')),
      createSignedUrl: vi.fn().mockRejectedValue(new Error('ECONNRESET')),
      info: vi
        .fn()
        .mockResolvedValueOnce({
          data: null,
          error: { code: 'InvalidJWT', status: 403, message: 'Invalid JWT' },
        })
        .mockRejectedValueOnce(new Error('AbortError: timeout')),
    };
    const storage = new TestableStorageService(fakeBucket);

    await expect(
      storage.createSignedUploadUrl('karya/assignments/x/submissions/a.pdf'),
    ).rejects.toThrow(ServiceUnavailableException);
    await expect(
      storage.createSignedDownloadUrl('karya/assignments/x/submissions/a.pdf'),
    ).rejects.toThrow(ServiceUnavailableException);
    await expect(
      storage.assertObjectValid('karya/assignments/x/submissions/a.pdf', {
        maxBytes: MAX_SUBMISSION_FILE_BYTES,
        allowedMimes: ALLOWED_SUBMISSION_MIMES,
      }),
    ).rejects.toThrow(ServiceUnavailableException);
    await expect(
      storage.assertObjectValid('karya/assignments/x/submissions/a.pdf', {
        maxBytes: MAX_SUBMISSION_FILE_BYTES,
        allowedMimes: ALLOWED_SUBMISSION_MIMES,
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
