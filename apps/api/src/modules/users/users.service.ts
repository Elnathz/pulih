import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { UserProfile } from '@pulih/contracts';
import { UsernameTakenException } from '../../common/api-exception.filter.js';
import { PrismaService } from '../database/prisma.service.js';
import type { BootstrapProfileDto } from './dto/bootstrap-profile.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';

const profileSelect = {
  id: true, username: true, timezone: true, locale: true, status: true, adultConfirmedAt: true, hideStreak: true,
  roles: { select: { role: { select: { code: true } } } },
} as const;

type ProfileRecord = {
  id: string; username: string; timezone: string; locale: string; status: UserProfile['status'];
  adultConfirmedAt: Date | null; hideStreak?: boolean; roles: { role: { code: string } }[];
};

function profileView(profile: ProfileRecord): UserProfile {
  return {
    id: profile.id, username: profile.username, timezone: profile.timezone, locale: profile.locale,
    status: profile.status, adultConfirmed: profile.adultConfirmedAt !== null,
    hideStreak: Boolean(profile.hideStreak),
    roles: profile.roles.map(({ role }) => role.code).filter((code) => code !== 'MODERATOR'),
  };
}

function retryView(profile: ProfileRecord, input: BootstrapProfileDto): UserProfile {
  if (profile.username !== input.username || profile.timezone !== input.timezone || !profile.adultConfirmedAt) {
    throw new ConflictException();
  }
  return profileView(profile);
}

@Injectable()
export class UsersService {
  constructor(private readonly database: PrismaService) {}

  async bootstrap(authUserId: string, input: BootstrapProfileDto, requestId: string): Promise<UserProfile> {
    if (input.adultConsent !== true) throw new BadRequestException();
    const database = this.database.getClient();
    try {
      return await database.$transaction(async (tx) => {
        const existing = await tx.profile.findUnique({ where: { authUserId }, select: profileSelect });
        if (existing) return retryView(existing, input);

        const role = await tx.role.findUnique({ where: { code: 'USER' }, select: { id: true } });
        if (!role) throw new ServiceUnavailableException();
        const profile = await tx.profile.create({
          data: {
            authUserId, username: input.username, timezone: input.timezone, locale: 'id',
            status: 'ACTIVE', adultConfirmedAt: new Date(),
            roles: { create: { role: { connect: { id: role.id } } } },
          },
          select: profileSelect,
        });
        await tx.auditLog.create({
          data: {
            actorId: profile.id, action: 'role_assigned', entityType: 'profile', entityId: profile.id,
            requestId, metadata: { role: 'USER', source: 'bootstrap' }, occurredAt: new Date(),
          },
        });
        return profileView(profile);
      });
    } catch (error) {
      if (error instanceof ConflictException || error instanceof ServiceUnavailableException) throw error;
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        try {
          const existing = await database.profile.findUnique({ where: { authUserId }, select: profileSelect });
          if (existing) return retryView(existing, input);
        } catch (retryError) {
          if (retryError instanceof ConflictException) throw retryError;
          throw new ServiceUnavailableException();
        }
        throw new UsernameTakenException();
      }
      throw new ServiceUnavailableException();
    }
  }

  async updateProfile(authUserId: string, profileId: string, input: UpdateProfileDto): Promise<UserProfile> {
    if (
      input.username === undefined &&
      input.timezone === undefined &&
      input.hideStreak === undefined
    ) {
      throw new BadRequestException();
    }
    try {
      return await this.database.getClient().$transaction(async (tx) => {
        const profiles = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM pulih_private.profiles
          WHERE id = ${profileId}::uuid AND auth_user_id = ${authUserId}::uuid FOR UPDATE`;
        if (!profiles.length) throw new NotFoundException();
        const consents = await tx.consent.findMany({
          where: { userId: profileId, purpose: { in: ['terms', 'privacy'] }, revokedAt: null },
          select: { purpose: true },
        });
        if (!consents.some((consent) => consent.purpose === 'terms') || !consents.some((consent) => consent.purpose === 'privacy')) {
          throw new ForbiddenException();
        }
        const result = await tx.profile.updateMany({
          where: {
            id: profileId, authUserId, status: 'ACTIVE', adultConfirmedAt: { not: null },
            roles: { some: { role: { code: { in: ['USER', 'PARTNER', 'PROFESSIONAL', 'ADMIN'] } } } },
          },
          data: {
            ...(input.username !== undefined ? { username: input.username } : {}),
            ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
            ...(input.hideStreak !== undefined ? { hideStreak: input.hideStreak } : {}),
          },
        });
        if (result.count !== 1) throw new NotFoundException();
        const profile = await tx.profile.findUnique({ where: { id: profileId }, select: profileSelect });
        if (!profile) throw new NotFoundException();
        return profileView(profile);
      });
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) throw error;
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new UsernameTakenException();
      }
      throw new ServiceUnavailableException();
    }
  }
}
