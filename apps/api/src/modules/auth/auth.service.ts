import { ForbiddenException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { AuthRuntime } from './auth-runtime.js';
import type { UserProfile } from '@pulih/contracts';

export interface RequestIdentity {
  authUserId: string;
  profile: UserProfile | null;
  hasRequiredConsents?: boolean;
}

interface AuthenticatedProfileRow {
  id: string;
  username: string;
  timezone: string;
  locale: string;
  status: UserProfile['status'];
  adult_confirmed_at: Date | null;
  hide_streak: boolean;
  roles: string[];
  has_terms_consent: boolean;
  has_privacy_consent: boolean;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AuthService {
  constructor(private readonly database: PrismaService, private readonly runtime: AuthRuntime) {}

  async authenticate(token: string): Promise<RequestIdentity> {
    const { authUserId } = await this.runtime.verify(token);
    return this.loadIdentity(authUserId);
  }

  /**
   * Socket handshake path. Same verification and profile lookup as REST, plus
   * the token expiry so the gateway can disconnect the socket when it lapses.
   */
  async authenticateSocket(
    token: string,
  ): Promise<{ identity: RequestIdentity; expiresAt: Date }> {
    const { authUserId, expiresAt } = await this.runtime.verify(token);
    return { identity: await this.loadIdentity(authUserId), expiresAt };
  }

  private async loadIdentity(authUserId: string): Promise<RequestIdentity> {
    if (!UUID_PATTERN.test(authUserId)) {
      return { authUserId, profile: null, hasRequiredConsents: false };
    }
    try {
      const rows = await this.database.getClient().$queryRaw<AuthenticatedProfileRow[]>`
        SELECT
          p.id,
          p.username,
          p.timezone,
          p.locale,
          p.status::text AS status,
          p.adult_confirmed_at,
          p.hide_streak,
          COALESCE(
            ARRAY(
              SELECT r.code
              FROM pulih_private.user_roles ur
              JOIN pulih_private.roles r ON r.id = ur.role_id
              WHERE ur.user_id = p.id AND r.code <> 'MODERATOR'
              ORDER BY r.code ASC
            ),
            ARRAY[]::text[]
          ) AS roles,
          EXISTS (
            SELECT 1
            FROM pulih_private.consents c
            WHERE c.user_id = p.id AND c.purpose = 'terms' AND c.revoked_at IS NULL
          ) AS has_terms_consent,
          EXISTS (
            SELECT 1
            FROM pulih_private.consents c
            WHERE c.user_id = p.id AND c.purpose = 'privacy' AND c.revoked_at IS NULL
          ) AS has_privacy_consent
        FROM pulih_private.profiles p
        WHERE p.auth_user_id = ${authUserId}::uuid
        LIMIT 1
      `;
      const profile = rows[0];
      return {
        authUserId,
        profile: profile
          ? {
              id: profile.id,
              username: profile.username,
              timezone: profile.timezone,
              locale: profile.locale,
              status: profile.status,
              adultConfirmed: profile.adult_confirmed_at !== null,
              hideStreak: Boolean(profile.hide_streak),
              roles: Array.isArray(profile.roles) ? profile.roles : [],
            }
          : null,
        hasRequiredConsents: Boolean(
          profile?.has_terms_consent && profile?.has_privacy_consent,
        ),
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
