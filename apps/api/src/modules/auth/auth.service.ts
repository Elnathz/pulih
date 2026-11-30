import { ForbiddenException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { AuthRuntime } from './auth-runtime.js';
import type { UserProfile } from '@pulih/contracts';

export interface RequestIdentity {
  authUserId: string;
  profile: UserProfile | null;
}

@Injectable()
export class AuthService {
  constructor(private readonly database: PrismaService, private readonly runtime: AuthRuntime) {}

  async authenticate(token: string): Promise<RequestIdentity> {
    const { authUserId } = await this.runtime.verify(token);
    try {
      const profile = await this.database.getClient().profile.findUnique({
        where: { authUserId },
        select: {
          id: true,
          username: true,
          timezone: true,
          locale: true,
          status: true,
          adultConfirmedAt: true,
          roles: { select: { role: { select: { code: true } } } },
        },
      });
      return {
        authUserId,
        profile: profile ? {
          id: profile.id,
          username: profile.username,
          timezone: profile.timezone,
          locale: profile.locale,
          status: profile.status,
          adultConfirmed: profile.adultConfirmedAt !== null,
          roles: profile.roles.map(({ role }) => role.code),
        } : null,
      };
    } catch {
      throw new ServiceUnavailableException();
    }
  }

  async assertEmailVerified(token: string, subject: string): Promise<void> {
    await this.runtime.assertEmailVerified(token, subject);
  }

  async assertRequiredConsents(profileId: string): Promise<void> {
    let purposes: { purpose: string }[];
    try {
      purposes = await this.database.getClient().consent.findMany({
        where: { userId: profileId, purpose: { in: ['terms', 'privacy'] }, revokedAt: null },
        select: { purpose: true },
      });
    } catch { throw new ServiceUnavailableException(); }
    if (!purposes.some((item) => item.purpose === 'terms') || !purposes.some((item) => item.purpose === 'privacy')) {
      throw new ForbiddenException();
    }
  }
}
