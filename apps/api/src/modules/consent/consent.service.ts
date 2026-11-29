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

  async record(authUserId: string, profileId: string, input: RecordConsentDto, requestId: string): Promise<ConsentRecord> {
    if (!input.consentId) throw new BadRequestException();
    if (input.granted) assertCurrentConsentVersion(input.purpose, input.version, process.env.CONSENT_CURRENT_VERSIONS);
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
        if (input.granted) {
          const existing = await tx.consent.findUnique({ where: { id: input.consentId } });
          if (existing) {
            if (existing.userId !== profileId || existing.purpose !== input.purpose || existing.version !== input.version || existing.revokedAt) {
              throw new ConflictException();
            }
            return view(existing);
          }
        }
        const active = await tx.consent.findFirst({ where: { userId: profileId, purpose: input.purpose, revokedAt: null } });
        if (input.granted && active?.version === input.version) throw new ConflictException();

        if (!input.granted && active && (active.version !== input.version || active.id !== input.consentId)) throw new ConflictException();
        if (!input.granted && !active) {
          const previous = await tx.consent.findFirst({
            where: { id: input.consentId, userId: profileId, purpose: input.purpose, version: input.version, revokedAt: { not: null } },
            orderBy: [{ grantedAt: 'desc' }, { id: 'desc' }],
          });
          if (!previous) throw new NotFoundException();
          return view(previous);
        }

        const now = new Date();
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
          if (!input.granted) return view({ ...active, revokedAt: now });
        }
        const created = await tx.consent.create({ data: {
          id: input.consentId, userId: profileId, purpose: input.purpose, version: input.version, grantedAt: now,
        } });
        await tx.auditLog.create({ data: {
          actorId: profileId, action: 'consent_granted', entityType: 'consent', entityId: created.id,
          requestId, occurredAt: now, metadata: { purpose: input.purpose, version: input.version },
        } });
        return view(created);
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') throw new ConflictException();
      throw new ServiceUnavailableException();
    }
  }
}
