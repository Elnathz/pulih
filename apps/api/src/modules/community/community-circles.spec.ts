import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service.js';
import { CommunityService } from './community.service.js';

const userId = '11111111-1111-4111-8111-111111111111';
const authUserId = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const circleId = 'a7f07001-0000-4000-8000-000000000001';
const idemKey = '44444444-4444-4444-8444-444444444444';
const actor = { profileId: userId, authUserId, requestId };

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString('base64');
  process.env.KEY_VERSION = '1';
});

describe('CommunityService F07 Recovery Circles (D-037)', () => {
  it('lists active circles with member counts and joined flags', async () => {
    const client = {
      circle: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: circleId,
            slug: 'pemulihan',
            title: 'Lingkar Pemulihan Harian',
            description: 'Ruang berbagi langkah kecil.',
            rules: 'Gunakan nama samaran.',
            _count: { members: 4 },
            members: [{ userId }],
          },
        ]),
      },
    };
    const service = new CommunityService(
      { getClient: () => client } as unknown as PrismaService,
    );

    const circles = await service.listCircles(userId);
    expect(circles).toEqual([
      {
        id: circleId,
        slug: 'pemulihan',
        title: 'Lingkar Pemulihan Harian',
        description: 'Ruang berbagi langkah kecil.',
        rules: 'Gunakan nama samaran.',
        memberCount: 4,
        joined: true,
      },
    ]);
  });

  it('rejects join and leave on missing or inactive circles with 404', async () => {
    const tx = {
      circle: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const service = new CommunityService({
      getClient: () => ({
        $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx),
      }),
    } as unknown as PrismaService);

    await expect(
      service.setCircleMembership(circleId, true, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.setCircleMembership(circleId, false, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('joins and leaves an active circle idempotently', async () => {
    const circleRow = {
      id: circleId,
      slug: 'pemulihan',
      title: 'Lingkar Pemulihan Harian',
      description: 'Ruang berbagi langkah kecil.',
      rules: 'Gunakan nama samaran.',
      active: true,
    };
    const tx = {
      circle: {
        findUnique: vi.fn().mockResolvedValue(circleRow),
      },
      circleMember: {
        upsert: vi.fn().mockResolvedValue({ circleId, userId }),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        count: vi.fn().mockResolvedValueOnce(5).mockResolvedValueOnce(4),
      },
    };
    const service = new CommunityService({
      getClient: () => ({
        $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx),
      }),
    } as unknown as PrismaService);

    const joined = await service.setCircleMembership(circleId, true, actor);
    expect(joined).toMatchObject({ id: circleId, joined: true, memberCount: 5 });
    expect(tx.circleMember.upsert).toHaveBeenCalledTimes(1);

    const left = await service.setCircleMembership(circleId, false, actor);
    expect(left).toMatchObject({ id: circleId, joined: false, memberCount: 4 });
    expect(tx.circleMember.deleteMany).toHaveBeenCalledTimes(1);
  });

  it('keeps general Ruang Cerita feed isolated (circleId: null) unless circleId or bookmarkedOnly is specified', async () => {
    const client = {
      userBlock: { findMany: vi.fn().mockResolvedValue([]) },
      circle: { findUnique: vi.fn().mockResolvedValue({ id: circleId, active: true }) },
      post: { findMany: vi.fn().mockResolvedValue([]) },
      comment: { groupBy: vi.fn().mockResolvedValue([]) },
    };
    const service = new CommunityService(
      { getClient: () => client } as unknown as PrismaService,
    );

    await service.listFeed(userId, { limit: 20 });
    expect(client.post.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'APPROVED', circleId: null }),
      }),
    );

    await service.listFeed(userId, { limit: 20, circleId });
    expect(client.post.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'APPROVED', circleId }),
      }),
    );

    await service.listFeed(userId, { limit: 20, bookmarkedOnly: true });
    const lastWhere = client.post.findMany.mock.calls.at(-1)?.[0]?.where as Record<
      string,
      unknown
    >;
    expect(lastWhere.circleId).toBeUndefined();
  });

  it('rejects creating a circle post with 403 when user has not joined the circle', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: userId, permitted: true }]),
      consent: {
        findMany: vi
          .fn()
          .mockResolvedValue([{ purpose: 'terms' }, { purpose: 'privacy' }]),
      },
      featureFlag: { findUnique: vi.fn().mockResolvedValue({ enabled: true }) },
      sanction: { findFirst: vi.fn().mockResolvedValue(null) },
      idempotencyKey: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue(null),
      },
      circle: { findUnique: vi.fn().mockResolvedValue({ id: circleId, active: true }) },
      circleMember: { findUnique: vi.fn().mockResolvedValue(null) },
      post: { count: vi.fn().mockResolvedValue(0), create: vi.fn() },
    };
    const service = new CommunityService({
      getClient: () => ({
        $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx),
      }),
    } as unknown as PrismaService);

    await expect(
      service.createPost(
        {
          category: 'JOURNEY',
          body: 'Hari ini coba fokus kerja dan jauhi pemicu.',
          circleId,
        },
        actor,
        idemKey,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(tx.circleMember.findUnique).toHaveBeenCalledTimes(1);
    expect(tx.post.create).not.toHaveBeenCalled();
  });
});
