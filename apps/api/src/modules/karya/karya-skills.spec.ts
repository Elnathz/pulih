import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service.js';
import type { StorageService } from './storage.service.js';
import { KaryaService } from './karya.service.js';
import {
  computeJobSkillMatch,
  resolveVerifiedWorkLevel,
} from './karya-skills-rules.js';

const workerId = '11111111-1111-4111-8111-111111111111';
const skillId = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const actor = { profileId: workerId, roles: ['USER'], requestId };

describe('karya-skills-rules', () => {
  it('marks jobs with no skill requirements as eligible', () => {
    expect(computeJobSkillMatch([], new Map())).toEqual({
      matchedCount: 0,
      totalRequired: 0,
      eligible: true,
    });
  });

  it('computes partial and full skill matches accurately', () => {
    const reqs = [
      { skillCode: 'DATA_ENTRY', minLevel: 1 },
      { skillCode: 'WRITING', minLevel: 2 },
    ];
    expect(computeJobSkillMatch(reqs, new Map([['DATA_ENTRY', 1]]))).toEqual({
      matchedCount: 1,
      totalRequired: 2,
      eligible: false,
    });
    expect(
      computeJobSkillMatch(
        reqs,
        new Map([
          ['DATA_ENTRY', 2],
          ['WRITING', 2],
        ]),
      ),
    ).toEqual({
      matchedCount: 2,
      totalRequired: 2,
      eligible: true,
    });
  });

  it('promotes self-declared skills to VERIFIED_WORK without regressing higher verified levels', () => {
    const now = new Date('2026-12-09T14:00:00.000Z');
    const previousVerified = new Date('2026-12-01T10:00:00.000Z');

    expect(resolveVerifiedWorkLevel(null, 1, now)).toEqual({
      level: 1,
      source: 'VERIFIED_WORK',
      verifiedAt: now,
    });

    expect(
      resolveVerifiedWorkLevel(
        { level: 2, source: 'SELF_DECLARED', verifiedAt: null },
        1,
        now,
      ),
    ).toEqual({
      level: 2,
      source: 'VERIFIED_WORK',
      verifiedAt: now,
    });

    expect(
      resolveVerifiedWorkLevel(
        { level: 3, source: 'VERIFIED_WORK', verifiedAt: previousVerified },
        1,
        now,
      ),
    ).toEqual({
      level: 3,
      source: 'VERIFIED_WORK',
      verifiedAt: previousVerified,
    });

    expect(
      resolveVerifiedWorkLevel(
        { level: 4, source: 'ADMIN_VERIFIED', verifiedAt: previousVerified },
        2,
        now,
      ),
    ).toEqual({
      level: 4,
      source: 'ADMIN_VERIFIED',
      verifiedAt: previousVerified,
    });
  });
});

describe('KaryaService user_skills (D-036)', () => {
  const storageStub = {} as unknown as StorageService;

  it('rejects self-declared level above 2 with 422', async () => {
    const client = {
      skill: { findUnique: vi.fn() },
    };
    const service = new KaryaService(
      { getClient: () => client } as unknown as PrismaService,
      storageStub,
    );
    await expect(
      service.upsertMySkill('data_entry', { level: 3 }, actor),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('rejects unknown or inactive skills with 404', async () => {
    const tx = {
      skill: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const client = {
      $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx),
    };
    const service = new KaryaService(
      { getClient: () => client } as unknown as PrismaService,
      storageStub,
    );
    await expect(
      service.upsertMySkill('unknown_skill', { level: 1 }, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects overwriting a VERIFIED_WORK skill via self-declared PUT with 409', async () => {
    const now = new Date('2026-12-09T14:00:00.000Z');
    const tx = {
      skill: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: skillId, code: 'DATA_ENTRY', name: 'Entri Data', active: true }),
      },
      userSkill: {
        findUnique: vi.fn().mockResolvedValue({
          userId: workerId,
          skillId,
          level: 2,
          source: 'VERIFIED_WORK',
          verifiedAt: now,
          updatedAt: now,
        }),
        upsert: vi.fn(),
      },
    };
    const client = {
      $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx),
    };
    const service = new KaryaService(
      { getClient: () => client } as unknown as PrismaService,
      storageStub,
    );
    await expect(
      service.upsertMySkill('data_entry', { level: 1 }, actor),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.userSkill.upsert).not.toHaveBeenCalled();
  });

  it('rejects deleting a VERIFIED_WORK skill with 409 and deletes SELF_DECLARED cleanly', async () => {
    const now = new Date('2026-12-09T14:00:00.000Z');
    const verifiedTx = {
      skill: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: skillId, code: 'DATA_ENTRY', name: 'Entri Data', active: true }),
      },
      userSkill: {
        findUnique: vi.fn().mockResolvedValue({
          userId: workerId,
          skillId,
          level: 2,
          source: 'VERIFIED_WORK',
          verifiedAt: now,
          updatedAt: now,
        }),
        delete: vi.fn(),
      },
    };
    const serviceVerified = new KaryaService(
      {
        getClient: () => ({
          $transaction: (fn: (arg: typeof verifiedTx) => unknown) => fn(verifiedTx),
        }),
      } as unknown as PrismaService,
      storageStub,
    );
    await expect(
      serviceVerified.deleteMySkill('data_entry', actor),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(verifiedTx.userSkill.delete).not.toHaveBeenCalled();

    const selfTx = {
      skill: verifiedTx.skill,
      userSkill: {
        findUnique: vi.fn().mockResolvedValue({
          userId: workerId,
          skillId,
          level: 1,
          source: 'SELF_DECLARED',
          verifiedAt: null,
          updatedAt: now,
        }),
        delete: vi.fn().mockResolvedValue({}),
      },
    };
    const serviceSelf = new KaryaService(
      {
        getClient: () => ({
          $transaction: (fn: (arg: typeof selfTx) => unknown) => fn(selfTx),
        }),
      } as unknown as PrismaService,
      storageStub,
    );
    await expect(serviceSelf.deleteMySkill('data_entry', actor)).resolves.toEqual({
      deleted: true,
      skillCode: 'DATA_ENTRY',
    });
    expect(selfTx.userSkill.delete).toHaveBeenCalledTimes(1);
  });
});
