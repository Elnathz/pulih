import { ConflictException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../database/prisma.service.js';
import { KaryaService } from './karya.service.js';
import type { StorageService } from './storage.service.js';
import { describe, expect, it, vi } from 'vitest';
import {
  buildKaryaImageKey,
  karyaImageMatchesMime,
  validateKaryaImageKey,
  validateKaryaImageUpload,
} from './karya-image.js';

const ownerId = '00000000-0000-4000-8000-000000000001';
const otherId = '00000000-0000-4000-8000-000000000002';

describe('Karya image uploads', () => {
  it('accepts JPEG and PNG within the image size limit', () => {
    expect(validateKaryaImageUpload('image/png', 2_097_152)).toBe('png');
    expect(validateKaryaImageUpload('image/jpeg', 1)).toBe('jpg');
    expect(() => validateKaryaImageUpload('image/svg+xml', 100)).toThrow();
    expect(() => validateKaryaImageUpload('image/png', 2_097_153)).toThrow();
  });

  it('binds an image key to its owner and intended use', () => {
    const key = buildKaryaImageKey(ownerId, 'PARTNER_LOGO', 'png');
    expect(validateKaryaImageKey(key, ownerId, 'PARTNER_LOGO')).toBe(
      'image/png',
    );
    expect(() => validateKaryaImageKey(key, otherId, 'PARTNER_LOGO')).toThrow();
    expect(() => validateKaryaImageKey(key, ownerId, 'JOB_COVER')).toThrow();
    expect(() =>
      validateKaryaImageKey(key + '/example.png', ownerId, 'PARTNER_LOGO'),
    ).toThrow();
  });

  it('checks the byte signature against the declared format', () => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/6X0Q9sAAAAASUVORK5CYII=',
      'base64',
    );
    expect(karyaImageMatchesMime(png, 'image/png')).toBe(true);
    expect(karyaImageMatchesMime(png, 'image/jpeg')).toBe(false);
    expect(karyaImageMatchesMime(png.subarray(0, 16), 'image/png')).toBe(false);
    expect(
      karyaImageMatchesMime(Uint8Array.of(0xff, 0xd8, 0xff), 'image/jpeg'),
    ).toBe(false);
  });
});

describe('Karya cover access', () => {
  it('keeps a draft image private to its partner and the admin reviewer', async () => {
    const job = {
      coverObjectKey: 'private/cover.png',
      status: 'DRAFT',
      fundingStatus: 'UNFUNDED',
      partner: { ownerId, status: 'VERIFIED' },
    };
    const findUnique = vi.fn(async () => job);
    const sign = vi.fn(async () => ({
      objectKey: 'private/cover.png',
      downloadUrl: 'https://storage.example/cover',
      expiresInSeconds: 300,
    }));
    const database = {
      getClient: () => ({ job: { findUnique } }),
    } as unknown as PrismaService;
    const storage = {
      createSignedDownloadUrl: sign,
    } as unknown as StorageService;
    const service = new KaryaService(database, storage);
    const requestId = 'image-test';
    const jobId = '00000000-0000-4000-8000-000000000003';
    await expect(
      service.signJobCover(jobId, {
        profileId: otherId,
        roles: ['USER', 'PARTNER'],
        requestId,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(sign).not.toHaveBeenCalled();
    await expect(
      service.signJobCover(jobId, {
        profileId: ownerId,
        roles: ['PARTNER'],
        requestId,
      }),
    ).resolves.toHaveProperty('downloadUrl');
    await expect(
      service.signJobCover(jobId, {
        profileId: otherId,
        roles: ['ADMIN'],
        requestId,
      }),
    ).resolves.toHaveProperty('downloadUrl');
    job.status = 'OPEN';
    job.fundingStatus = 'SANDBOX_FUNDED';
    await expect(
      service.signJobCover(jobId, {
        profileId: otherId,
        roles: ['USER'],
        requestId,
      }),
    ).resolves.toHaveProperty('downloadUrl');
    expect(sign).toHaveBeenCalledTimes(3);
  });
});

describe('Karya cover review', () => {
  it('rejects approval when the current cover belongs to a newer revision', async () => {
    const tx = {
      idempotencyKey: { deleteMany: vi.fn(), findUnique: vi.fn() },
      $queryRaw: vi.fn(async () => [{
        status: 'REVIEW',
        revision: 2,
        partner_owner_id: ownerId,
        partner_status: 'VERIFIED',
        deadline_at: new Date(Date.now() + 60_000),
        cover_object_key: buildKaryaImageKey(ownerId, 'JOB_COVER', 'png'),
      }]),
      job: { update: vi.fn() },
    };
    const database = {
      getClient: () => ({
        $transaction: (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
      }),
    } as unknown as PrismaService;
    const assertObjectValid = vi.fn();
    const storage = { assertObjectValid } as unknown as StorageService;
    const service = new KaryaService(database, storage);
    await expect(service.decideAdminJob(
      '00000000-0000-4000-8000-000000000003',
      { decision: 'APPROVE', reasonCode: 'FUNDING_VERIFIED', revision: 1 },
      { profileId: otherId, roles: ['ADMIN'], requestId: 'review-test' },
      'review-test-key',
    )).rejects.toBeInstanceOf(ConflictException);
    expect(assertObjectValid).not.toHaveBeenCalled();
    expect(tx.job.update).not.toHaveBeenCalled();
  });
});
