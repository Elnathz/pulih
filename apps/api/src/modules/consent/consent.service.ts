import { createHash } from 'node:crypto';
import { BadRequestException, ConflictException, HttpException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { ConsentPurpose, ConsentRecord } from '@pulih/contracts';
import { PrismaService } from '../database/prisma.service.js';
import { assertCurrentConsentVersion } from './consent-version.js';
import type { RecordConsentDto } from './dto/record-consent.dto.js';

function view(record: { id: string; purpose: string; version: string; grantedAt: Date; revokedAt: Date | null }): ConsentRecord {
  return { id: record.id, purpose: record.purpose as ConsentPurpose, version: record.version,
    grantedAt: record.grantedAt.toISOString(), revokedAt: record.revokedAt?.toISOString() ?? null };
}

@Injectable()
export class ConsentService {
  constructor(private readonly database: PrismaService) {}

  async list(profileId: string): Promise<ConsentRecord[]> {
    try {
      const records = await this.database.getClient().consent.findMany({
        where: { userId: profileId, revokedAt: null }, orderBy: { purpose: 'asc' },
      });
      return records.map(view);
    } catch { throw new ServiceUnavailableException(); }
  }

  async record(authUserId: string, profileId: string, input: RecordConsentDto, requestId: string, idempotencyKey: string): Promise<ConsentRecord> {
    if (!input.consentId || !idempotencyKey) throw new BadRequestException();
    const consentId = input.consentId.toLowerCase();
    const requestHash = createHash('sha256').update(JSON.stringify([input.purpose, input.version, input.granted, consentId])).digest('hex');
    try {
      return await this.database.getClient().$transaction(async (tx) => {
        const profiles = await tx.$queryRaw<{ id: string }[]>`
          SELECT p.id FROM pulih_private.profiles p
          WHERE p.id = ${profileId}::uuid AND p.auth_user_id = ${authUserId}::uuid
            AND p.status = 'ACTIVE' AND p.adult_confirmed_at IS NOT NULL
            AND EXISTS (SELECT 1 FROM pulih_private.user_roles ur
              JOIN pulih_private.roles r ON r.id = ur.role_id
              WHERE ur.user_id = p.id AND r.code IN ('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN'))
          FOR UPDATE`;
        if (!profiles.length) throw new NotFoundException();
        const now = new Date();
        await tx.idempotencyKey.deleteMany({ where: { userId: profileId, operation: 'consent.record', expiresAt: { lte: now } } });
        const prior = await tx.idempotencyKey.findUnique({ where: { userId_operation_key: { userId: profileId, operation: 'consent.record', key: idempotencyKey } } });
        if (prior && (prior.operation !== 'consent.record' || prior.requestHash !== requestHash)) throw new ConflictException();
        const finish = async (record: { id: string; purpose: string; version: string; grantedAt: Date; revokedAt: Date | null }) => {
          if (!prior) await tx.idempotencyKey.create({ data: {
            userId: profileId, key: idempotencyKey, operation: 'consent.record', requestHash,
            resourceId: record.id, resultStatus: 200, expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          } });
          return view(record);
        };
        if (input.granted) {
          const existing = await tx.consent.findUnique({ where: { id: consentId } });
          if (existing) {
            if (existing.userId !== profileId || existing.purpose !== input.purpose || existing.version !== input.version || existing.revokedAt) {
              throw new ConflictException();
            }
            return await finish(existing);
          }
          assertCurrentConsentVersion(input.purpose, input.version, process.env.CONSENT_CURRENT_VERSIONS);
        }
        const active = await tx.consent.findFirst({ where: { userId: profileId, purpose: input.purpose, revokedAt: null } });
        if (input.granted && active?.version === input.version) throw new ConflictException();

        if (!input.granted && active && (active.version !== input.version || active.id !== consentId)) throw new ConflictException();
        if (!input.granted && !active) {
          const previous = await tx.consent.findFirst({
            where: { id: consentId, userId: profileId, purpose: input.purpose, version: input.version, revokedAt: { not: null } },
            orderBy: [{ grantedAt: 'desc' }, { id: 'desc' }],
          });
          if (!previous) throw new NotFoundException();
          return await finish(previous);
        }

        if (active) {
          const updated = await tx.consent.updateMany({
            where: { id: active.id, userId: profileId, revokedAt: null }, data: { revokedAt: now },
          });
          if (updated.count !== 1) throw new ConflictException();
          await tx.auditLog.create({ data: {
            actorId: profileId, action: input.granted ? 'consent_version_replaced' : 'consent_revoked',
            entityType: 'consent', entityId: active.id, requestId, occurredAt: now,
            metadata: input.granted
              ? { purpose: input.purpose, fromVersion: active.version, toVersion: input.version }
              : { purpose: input.purpose, version: active.version },
          } });
          if (!input.granted) return await finish({ ...active, revokedAt: now });
        }
        const created = await tx.consent.create({ data: {
          id: consentId, userId: profileId, purpose: input.purpose, version: input.version, grantedAt: now,
        } });
        await tx.auditLog.create({ data: {
          actorId: profileId, action: 'consent_granted', entityType: 'consent', entityId: created.id,
          requestId, occurredAt: now, metadata: { purpose: input.purpose, version: input.version },
        } });
        return await finish(created);
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') throw new ConflictException();
      throw new ServiceUnavailableException();
    }
  }
}
