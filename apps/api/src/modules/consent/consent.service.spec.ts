import { createHash } from 'node:crypto';
import { ConflictException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service.js';
import { ConsentService } from './consent.service.js';

const subject = '11111111-1111-4111-8111-111111111111';
const profileId = '22222222-2222-4222-8222-222222222222';
const requestId = '33333333-3333-4333-8333-333333333333';
const idempotencyKey = '55555555-5555-4555-8555-555555555555';
const grantedAt = new Date('2026-11-29T00:00:00Z');
const revokedAt = new Date('2026-11-29T01:00:00Z');
const active = { id: '44444444-4444-4444-8444-444444444444', userId: profileId, purpose: 'privacy', version: 'v1', grantedAt, revokedAt: null };
const expected = { id: active.id, purpose: 'privacy', version: 'v1', grantedAt: grantedAt.toISOString(), revokedAt: null };

function setup(profiles: unknown[], consents: unknown[]) {
  const findFirst = vi.fn();
  for (const consent of consents) findFirst.mockResolvedValueOnce(consent);
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue(profiles),
    consent: { findFirst, findUnique: vi.fn().mockResolvedValue(null), updateMany: vi.fn().mockResolvedValue({ count: 1 }), create: vi.fn().mockResolvedValue(active) },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
    idempotencyKey: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }), findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({}) },
  };
  const client = { $transaction: (action: (value: typeof tx) => unknown) => action(tx) };
  return { service: new ConsentService({ getClient: () => client } as unknown as PrismaService), tx };
}

afterEach(() => { vi.unstubAllEnvs(); });

describe('ConsentService', () => {
  it('returns an existing current consent without creating another audit record', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v1"}');
    const { service, tx } = setup([{ id: profileId }], [active]);
    tx.consent.findUnique.mockResolvedValue(active);
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: active.id }, requestId, idempotencyKey))
      .resolves.toEqual(expected);
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('fails closed for grants without a configured current version', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '');
    await expect(setup([{ id: profileId }], []).service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: active.id }, requestId, idempotencyKey))
      .rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('returns the original revocation timestamp on a retry without a new audit', async () => {
    const { service, tx } = setup([{ id: profileId }], [null, { ...active, revokedAt }]);
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: false, consentId: active.id }, requestId, idempotencyKey))
      .resolves.toEqual({ ...expected, revokedAt: revokedAt.toISOString() });
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('does not disclose or modify consent for another owner', async () => {
    await expect(setup([], []).service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: false, consentId: active.id }, requestId, idempotencyKey))
      .rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a stale revocation while another version remains active', async () => {
    const { service, tx } = setup([{ id: profileId }], [{ ...active, version: 'v2' }]);
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: false, consentId: active.id }, requestId, idempotencyKey))
      .rejects.toBeInstanceOf(ConflictException);
    expect(tx.consent.updateMany).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('revokes only an active record owned by the current profile', async () => {
    const { service, tx } = setup([{ id: profileId }], [active]);
    const result = await service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: false, consentId: active.id }, requestId, idempotencyKey);
    expect(result.revokedAt).not.toBeNull();
    expect(tx.consent.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: active.id, userId: profileId, revokedAt: null },
    }));
    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('never revokes a newer grant when retrying an old revocation with the same version', async () => {
    const { service, tx } = setup([{ id: profileId }], [{ ...active, id: '55555555-5555-4555-8555-555555555555' }]);
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: false, consentId: active.id }, requestId, idempotencyKey))
      .rejects.toBeInstanceOf(ConflictException);
    expect(tx.consent.updateMany).not.toHaveBeenCalled();
  });

  it('never restores a revoked consent when an old grant is retried', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v1"}');
    const { service, tx } = setup([{ id: profileId }], [null]);
    tx.consent.findUnique.mockResolvedValue({ ...active, revokedAt });
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: active.id }, requestId, idempotencyKey))
      .rejects.toBeInstanceOf(ConflictException);
    expect(tx.consent.create).not.toHaveBeenCalled();
  });

  it('lists only active consents belonging to the authenticated profile', async () => {
    const findMany = vi.fn().mockResolvedValue([active]);
    const service = new ConsentService({ getClient: () => ({ consent: { findMany } }) } as unknown as PrismaService);
    await expect(service.list(profileId)).resolves.toEqual([expected]);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: profileId, revokedAt: null } }));
  });

  it('rejects an existing idempotency key when its request fingerprint differs', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v1"}');
    const { service, tx } = setup([{ id: profileId }], []);
    tx.idempotencyKey.findUnique.mockResolvedValue({ requestHash: 'different', resourceId: active.id });
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: active.id }, requestId, idempotencyKey))
      .rejects.toBeInstanceOf(ConflictException);
    expect(tx.consent.create).not.toHaveBeenCalled();
  });

  it('returns an active existing grant on retry after the current version changes', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v2"}');
    const { service, tx } = setup([{ id: profileId }], []);
    const requestHash = createHash('sha256').update(JSON.stringify(['privacy', 'v1', true, active.id])).digest('hex');
    tx.idempotencyKey.findUnique.mockResolvedValue({ operation: 'consent.record', requestHash, resourceId: active.id });
    tx.consent.findUnique.mockResolvedValue(active);
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: active.id }, requestId, idempotencyKey))
      .resolves.toEqual(expected);
    expect(tx.idempotencyKey.create).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('rejects a grant retry after revocation even when version configuration changed', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v2"}');
    const { service, tx } = setup([{ id: profileId }], []);
    const requestHash = createHash('sha256').update(JSON.stringify(['privacy', 'v1', true, active.id])).digest('hex');
    tx.idempotencyKey.findUnique.mockResolvedValue({ operation: 'consent.record', requestHash, resourceId: active.id });
    tx.consent.findUnique.mockResolvedValue({ ...active, revokedAt });
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: active.id }, requestId, idempotencyKey))
      .rejects.toBeInstanceOf(ConflictException);
    expect(tx.consent.create).not.toHaveBeenCalled();
  });

  it('stores the key for 24 hours and limits lazy cleanup to the current user and operation', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T00:00:00Z'));
    try {
      vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v1"}');
      const { service, tx } = setup([{ id: profileId }], [null]);
      await service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: active.id }, requestId, idempotencyKey);
      expect(tx.idempotencyKey.deleteMany).toHaveBeenCalledWith({ where: {
        userId: profileId, operation: 'consent.record', expiresAt: { lte: new Date('2026-11-30T00:00:00Z') },
      } });
      expect(tx.idempotencyKey.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({
        userId: profileId, key: idempotencyKey, operation: 'consent.record', expiresAt: new Date('2026-12-01T00:00:00Z'),
      }) }));
    } finally { vi.useRealTimers(); }
  });

  it('accepts the same consent UUID regardless of letter case when revoking', async () => {
    const consentId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const record = { ...active, id: consentId };
    const { service, tx } = setup([{ id: profileId }], [record]);
    const result = await service.record(subject, profileId, {
      purpose: 'privacy', version: 'v1', granted: false, consentId: consentId.toUpperCase(),
    }, requestId, idempotencyKey);
    expect(result.id).toBe(consentId);
    expect(tx.consent.updateMany).toHaveBeenCalled();
  });

  it('uses canonical UUIDs in retry fingerprints', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v1"}');
    const consentId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const { service, tx } = setup([{ id: profileId }], []);
    const requestHash = createHash('sha256').update(JSON.stringify(['privacy', 'v1', true, consentId])).digest('hex');
    tx.idempotencyKey.findUnique.mockResolvedValue({ operation: 'consent.record', requestHash, resourceId: consentId });
    tx.consent.findUnique.mockResolvedValue({ ...active, id: consentId });
    await expect(service.record(subject, profileId, { purpose: 'privacy', version: 'v1', granted: true, consentId: consentId.toUpperCase() }, requestId, idempotencyKey))
      .resolves.toMatchObject({ id: consentId });
  });
});
