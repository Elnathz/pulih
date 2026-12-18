import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ProfileSetupRequiredException } from '../../common/api-exception.filter.js';
import { ALLOW_CONSENT_SETUP, ALLOW_UNINITIALIZED, OPTIONAL_AUTH, PUBLIC_ROUTE, REPORT_PROFILE_SETUP_REQUIRED, REQUIRED_ROLES } from './auth.decorators.js';
import { AuthService, type RequestIdentity } from './auth.service.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, targets)) return true;

    const request = context.switchToHttp().getRequest<{
      method: string;
      headers: { authorization?: string };
      identity?: RequestIdentity;
    }>();
    const optionalAuth = this.reflector.getAllAndOverride<boolean>(OPTIONAL_AUTH, targets) ?? false;
    const rawAuthorization = request.headers.authorization?.trim() ?? '';
    if (optionalAuth && !rawAuthorization) {
      return true;
    }
    const match = /^Bearer ([^\s]+)$/i.exec(rawAuthorization);
    if (!match) throw new UnauthorizedException();
    const token = match[1];
    const identity = await this.auth.authenticate(token);
    if (!identity.profile && this.reflector.getAllAndOverride<boolean>(REPORT_PROFILE_SETUP_REQUIRED, targets)) {
      await this.auth.assertEmailVerified(token, identity.authUserId);
      throw new ProfileSetupRequiredException();
    }
    const bootstrap = this.reflector.getAllAndOverride<boolean>(ALLOW_UNINITIALIZED, targets) ?? false;

    if (bootstrap) {
      if (identity.profile && identity.profile.status !== 'ACTIVE') throw new ForbiddenException();
      await this.auth.assertEmailVerified(token, identity.authUserId);
    } else {
      const required = this.reflector.getAllAndOverride<string[]>(REQUIRED_ROLES, targets);
      if (!identity.profile || !required?.length || !required.some((role) => identity.profile!.roles.includes(role))) {
        throw new ForbiddenException();
      }
      if (!this.reflector.getAllAndOverride<boolean>(ALLOW_CONSENT_SETUP, targets)) {
        if (identity.hasRequiredConsents === false) {
          throw new ForbiddenException();
        }
        if (identity.hasRequiredConsents !== true) {
          await this.auth.assertRequiredConsents(identity.profile.id);
        }
      }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
        if (identity.profile.status !== 'ACTIVE' || !identity.profile.adultConfirmed) throw new ForbiddenException();
        await this.auth.assertEmailVerified(token, identity.authUserId);
      }
    }
    request.identity = identity;
    return true;
  }
}
