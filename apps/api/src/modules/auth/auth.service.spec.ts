import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import type { AuthRuntime } from './auth-runtime.js';
import type { PrismaService } from '../database/prisma.service.js';

const subject = '11111111-1111-4111-8111-111111111111';
const profileId = '22222222-2222-4222-8222-222222222222';

function setup(results: unknown[][], authUserId = subject) {
  const $queryRaw = vi.fn();
  for (const result of results) $queryRaw.mockResolvedValueOnce(result);
  const db = { getClient: () => ({ $queryRaw }) };
  const runtime = {
    verify: vi.fn().mockResolvedValue({ authUserId }),
    assertEmailVerified: vi.fn().mockResolvedValue(undefined),
  };
  return {
    service: new AuthService(
      db as unknown as PrismaService,
      runtime as unknown as AuthRuntime,
    ),
    $queryRaw,
  };
}

describe('AuthService', () => {
  it('returns the verified subject without a profile for onboarding', async () => {
    const { service } = setup([[]]);
    await expect(service.authenticate('synthetic')).resolves.toEqual({
      authUserId: subject,
      profile: null,
      hasRequiredConsents: false,
    });
  });

  it('skips database lookup when subject is not a valid UUID', async () => {
    const { service, $queryRaw } = setup([], 'not-a-uuid');
    await expect(service.authenticate('synthetic')).resolves.toEqual({
      authUserId: 'not-a-uuid',
      profile: null,
      hasRequiredConsents: false,
    });
    expect($queryRaw).not.toHaveBeenCalled();
  });

  it('loads current status, roles, and required consents in a single query on every request', async () => {
    const row = {
      id: profileId,
      username: 'samaran',
      timezone: 'Asia/Jakarta',
      locale: 'id',
      status: 'ACTIVE',
      adult_confirmed_at: new Date(),
      hide_streak: false,
      roles: ['USER'],
      has_terms_consent: true,
      has_privacy_consent: true,
    };
    const { service, $queryRaw } = setup([
      [row],
      [{ ...row, status: 'SUSPENDED', hide_streak: true, roles: [], has_privacy_consent: false }],
    ]);

    await expect(service.authenticate('synthetic')).resolves.toEqual({
      authUserId: subject,
      profile: {
        id: profileId,
        username: 'samaran',
        timezone: 'Asia/Jakarta',
        locale: 'id',
        status: 'ACTIVE',
        adultConfirmed: true,
        hideStreak: false,
        roles: ['USER'],
      },
      hasRequiredConsents: true,
    });

    await expect(service.authenticate('synthetic')).resolves.toEqual({
      authUserId: subject,
      profile: {
        id: profileId,
        username: 'samaran',
        timezone: 'Asia/Jakarta',
        locale: 'id',
        status: 'SUSPENDED',
        adultConfirmed: true,
        hideStreak: true,
        roles: [],
      },
      hasRequiredConsents: false,
    });
    expect($queryRaw).toHaveBeenCalledTimes(2);
  });

  it('fails closed without exposing database errors', async () => {
    const db = {
      getClient: () => ({
        $queryRaw: vi.fn().mockRejectedValue(new Error('sensitive database detail')),
      }),
    };
    const runtime = { verify: vi.fn().mockResolvedValue({ authUserId: subject }) };
    const service = new AuthService(
      db as unknown as PrismaService,
      runtime as unknown as AuthRuntime,
    );
    await expect(service.authenticate('synthetic')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    await expect(service.authenticate('synthetic')).rejects.not.toThrow(
      'sensitive database detail',
    );
  });

  it('requires active terms and privacy belonging to the current profile', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([{ purpose: 'terms' }])
      .mockResolvedValueOnce([{ purpose: 'terms' }, { purpose: 'privacy' }]);
    const service = new AuthService(
      { getClient: () => ({ consent: { findMany } }) } as unknown as PrismaService,
      {} as AuthRuntime,
    );
    await expect(service.assertRequiredConsents(profileId)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.assertRequiredConsents(profileId),
    ).resolves.toBeUndefined();
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: profileId,
          purpose: { in: ['terms', 'privacy'] },
          revokedAt: null,
        },
      }),
    );
  });
});
