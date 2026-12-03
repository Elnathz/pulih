import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRIVATE_BUCKET,
  readStorageConfig,
  StorageService,
} from './storage.service.js';

describe('StorageService config and fail-closed boundary (WBS 4.4)', () => {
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

  it('fails closed with 503 on signed URL generation when unconfigured', async () => {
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
        storage.createSignedDownloadUrl('karya/assignments/x/submissions/a.pdf'),
      ).rejects.toThrow(ServiceUnavailableException);
      await expect(
        storage.assertObjectExists('karya/assignments/x/submissions/a.pdf'),
      ).rejects.toThrow(ServiceUnavailableException);
    } finally {
      if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
      if (prevKey !== undefined) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
    }
  });
});
