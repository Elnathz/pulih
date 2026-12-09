import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UsernameTakenException } from '../../common/api-exception.filter.js';
import type { PrismaService } from '../database/prisma.service.js';
import { UsersService } from './users.service.js';

const subject = '11111111-1111-4111-8111-111111111111';
const profileId = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const input = { username: 'samaran', timezone: 'Asia/Jakarta', adultConsent: true } as const;
const row = {
  id: profileId, username: input.username, timezone: input.timezone, locale: 'id', status: 'ACTIVE',
  adultConfirmedAt: new Date('2026-11-29T00:00:00Z'), hideStreak: false, roles: [{ role: { code: 'USER' } }],
};
const expected = {
  id: profileId, username: input.username, timezone: input.timezone, locale: 'id', status: 'ACTIVE',
  adultConfirmed: true, hideStreak: false, roles: ['USER'],
};

function setup(existing: typeof row | null, rolePresent = true) {
  const tx = {
    profile: { findUnique: vi.fn().mockResolvedValue(existing), create: vi.fn().mockResolvedValue(row) },
    role: { findUnique: vi.fn().mockResolvedValue(rolePresent ? { id: 'role-id' } : null) },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
  const client = { $transaction: (action: (value: typeof tx) => unknown) => action(tx), profile: tx.profile };
  return { service: new UsersService({ getClient: () => client } as unknown as PrismaService), tx };
}

describe('UsersService bootstrap', () => {
  it('creates a profile and returns only approved fields', async () => {
    await expect(setup(null).service.bootstrap(subject, input, requestId)).resolves.toEqual(expected);
  });

  it('returns the existing profile on an identical retry', async () => {
    const { service } = setup(row);
    await expect(service.bootstrap(subject, input, requestId)).resolves.toEqual(expected);
  });

  it('rejects a retry with different profile data', async () => {
    await expect(setup(row).service.bootstrap(subject, { ...input, timezone: 'Asia/Makassar' }, requestId))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it('fails closed when the required default role is unavailable', async () => {
    await expect(setup(null, false).service.bootstrap(subject, input, requestId))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('resolves a concurrent retry only if its data matches the existing profile', async () => {
    const client = {
      $transaction: vi.fn().mockRejectedValue({ code: 'P2002' }),
      profile: { findUnique: vi.fn().mockResolvedValue(row) },
    };
    const service = new UsersService({ getClient: () => client } as unknown as PrismaService);
    await expect(service.bootstrap(subject, input, requestId)).resolves.toEqual(expected);
    const mismatch = await service.bootstrap(subject, { ...input, username: 'different' }, requestId).catch((error: unknown) => error);
    expect(mismatch).toBeInstanceOf(ConflictException);
    expect(mismatch).not.toBeInstanceOf(UsernameTakenException);
  });

  it('signals a safe username conflict without revealing the input value or database error', async () => {
    const client = {
      $transaction: vi.fn().mockRejectedValue({ code: 'P2002', meta: { target: ['profiles_username_lower_key'] } }),
      profile: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const service = new UsersService({ getClient: () => client } as unknown as PrismaService);
    const error = await service.bootstrap(subject, { ...input, username: 'rahasia_uji' }, requestId).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(UsernameTakenException);
    expect((error as UsernameTakenException).fields).toEqual([
      { field: 'username', message: 'Username sudah dipakai.' },
    ]);
    expect(JSON.stringify(error)).not.toContain('rahasia_uji');
    expect(JSON.stringify(error)).not.toContain('profiles_username_lower_key');
  });
});

describe('UsersService updateProfile', () => {
  function updateSetup(count: number) {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: profileId }]),
      consent: { findMany: vi.fn().mockResolvedValue([{ purpose: 'terms' }, { purpose: 'privacy' }]) },
      profile: {
        updateMany: vi.fn().mockResolvedValue({ count }),
        findUnique: vi.fn().mockResolvedValue(row),
      },
    };
    const client = { $transaction: (action: (value: typeof tx) => unknown) => action(tx) };
    return { service: new UsersService({ getClient: () => client } as unknown as PrismaService), tx };
  }

  it('updates only the active confirmed profile belonging to the token subject', async () => {
    const { service, tx } = updateSetup(1);
    await expect(service.updateProfile(subject, profileId, { timezone: 'Asia/Jakarta' })).resolves.toEqual(expected);
    expect(tx.profile.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: profileId, authUserId: subject, status: 'ACTIVE', adultConfirmedAt: { not: null } }),
    }));
  });

  it('returns 404 if the profile cannot be updated and rejects an empty change', async () => {
    await expect(updateSetup(0).service.updateProfile(subject, profileId, { username: 'other' }))
      .rejects.toBeInstanceOf(NotFoundException);
    await expect(updateSetup(1).service.updateProfile(subject, profileId, {}))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechecks consent in the mutation transaction before updating', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: profileId }]),
      consent: { findMany: vi.fn().mockResolvedValue([{ purpose: 'terms' }]) },
      profile: { updateMany: vi.fn() },
    };
    const service = new UsersService({ getClient: () => ({ $transaction: (fn: (value: typeof tx) => unknown) => fn(tx) }) } as unknown as PrismaService);
    await expect(service.updateProfile(subject, profileId, { timezone: 'Asia/Jakarta' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(tx.profile.updateMany).not.toHaveBeenCalled();
  });

  it('updates hideStreak alone without requiring username or timezone', async () => {
    const updatedRow = { ...row, hideStreak: true };
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: profileId }]),
      consent: { findMany: vi.fn().mockResolvedValue([{ purpose: 'terms' }, { purpose: 'privacy' }]) },
      profile: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue(updatedRow),
      },
    };
    const service = new UsersService({
      getClient: () => ({ $transaction: (fn: (value: typeof tx) => unknown) => fn(tx) }),
    } as unknown as PrismaService);
    await expect(
      service.updateProfile(subject, profileId, { hideStreak: true } as never),
    ).resolves.toEqual({ ...expected, hideStreak: true });
    expect(tx.profile.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ hideStreak: true }),
      }),
    );
  });

  it('signals a safe username conflict when updating to a taken username', async () => {
    const service = new UsersService({
      getClient: () => ({ $transaction: vi.fn().mockRejectedValue({ code: 'P2002' }) }),
    } as unknown as PrismaService);
    const error = await service.updateProfile(subject, profileId, { username: 'sudah_ada' }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(UsernameTakenException);
    expect((error as UsernameTakenException).fields).toEqual([
      { field: 'username', message: 'Username sudah dipakai.' },
    ]);
    expect(JSON.stringify(error)).not.toContain('sudah_ada');
  });
});
