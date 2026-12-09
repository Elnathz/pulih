import type { ExecutionContext } from '@nestjs/common';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { AllowConsentSetup, AllowUninitialized, OptionalAuth, Public, Roles } from './auth.decorators.js';
import { AuthGuard } from './auth-guard.js';
import type { AuthService, RequestIdentity } from './auth.service.js';

class ExampleController {
  @Public() health() {}
  @AllowUninitialized() bootstrap() {}
  @Roles('USER') read() {}
  @Roles('USER') write() {}
  @Roles('ADMIN') admin() {}
  @AllowConsentSetup() @Roles('USER') consent() {}
  @OptionalAuth() @Roles('USER') optional() {}
  unclassified() {}
}

const active: RequestIdentity = {
  authUserId: '11111111-1111-4111-8111-111111111111',
  profile: { id: '22222222-2222-4222-8222-222222222222', username: 'samaran', timezone: 'Asia/Jakarta', locale: 'id', status: 'ACTIVE', adultConfirmed: true, hideStreak: false, roles: ['USER'] },
};

function setup(handler: keyof ExampleController, method: string, identity: RequestIdentity = active, authorization = 'Bearer synthetic') {
  const request: { method: string; headers: { authorization?: string }; identity?: RequestIdentity } = { method, headers: { authorization } };
  const auth = { authenticate: vi.fn().mockResolvedValue(identity), assertEmailVerified: vi.fn().mockResolvedValue(undefined), assertRequiredConsents: vi.fn().mockResolvedValue(undefined) };
  const context = {
    getHandler: () => ExampleController.prototype[handler],
    getClass: () => ExampleController,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { guard: new AuthGuard(new Reflector(), auth as unknown as AuthService), context, auth, request };
}

describe('AuthGuard', () => {
  it('keeps explicitly public routes available without credentials', async () => {
    const { guard, context, auth } = setup('health', 'GET', active, '');
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(auth.authenticate).not.toHaveBeenCalled();
  });

  it('rejects missing credentials', async () => {
    const { guard, context } = setup('read', 'GET', active, '');
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('requires an explicitly permitted role', async () => {
    const denied = setup('admin', 'GET');
    await expect(denied.guard.canActivate(denied.context)).rejects.toBeInstanceOf(ForbiddenException);
    const missingPolicy = setup('unclassified', 'GET');
    await expect(missingPolicy.guard.canActivate(missingPolicy.context)).rejects.toBeInstanceOf(ForbiddenException);
    const allowed = setup('read', 'GET');
    await expect(allowed.guard.canActivate(allowed.context)).resolves.toBe(true);
    expect(allowed.request.identity).toEqual(active);
  });

  it('allows bootstrap without a profile only after checking email', async () => {
    const { guard, context, auth } = setup('bootstrap', 'POST', { ...active, profile: null });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(auth.assertEmailVerified).toHaveBeenCalledWith('synthetic', active.authUserId);
  });

  it('denies writes for suspended or unconfirmed-adult profiles', async () => {
    for (const profile of [
      { ...active.profile!, status: 'SUSPENDED' as const },
      { ...active.profile!, adultConfirmed: false },
    ]) {
      const { guard, context } = setup('write', 'PATCH', { ...active, profile });
      await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
    }
  });

  it('denies account features until required consents are active', async () => {
    const { guard, context, auth } = setup('read', 'GET');
    Object.assign(auth, { assertRequiredConsents: vi.fn().mockRejectedValue(new ForbiddenException()) });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('keeps consent setup available while required consents are absent', async () => {
    const { guard, context, auth } = setup('consent', 'GET');
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(auth.assertRequiredConsents).not.toHaveBeenCalled();
  });

  it('uses preloaded consent status from authenticate without a second DB query', async () => {
    const allowed = setup('read', 'GET', { ...active, hasRequiredConsents: true });
    await expect(allowed.guard.canActivate(allowed.context)).resolves.toBe(true);
    expect(allowed.auth.assertRequiredConsents).not.toHaveBeenCalled();

    const denied = setup('read', 'GET', { ...active, hasRequiredConsents: false });
    await expect(denied.guard.canActivate(denied.context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(denied.auth.assertRequiredConsents).not.toHaveBeenCalled();
  });

  it('allows guests without Authorization on @OptionalAuth routes while still strictly validating provided tokens', async () => {
    const guest = setup('optional', 'POST', active, '');
    await expect(guest.guard.canActivate(guest.context)).resolves.toBe(true);
    expect(guest.auth.authenticate).not.toHaveBeenCalled();
    expect(guest.request.identity).toBeUndefined();

    const malformed = setup('optional', 'POST', active, 'Basic dGVzdA==');
    await expect(malformed.guard.canActivate(malformed.context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    const signedIn = setup('optional', 'POST', active, 'Bearer synthetic');
    await expect(signedIn.guard.canActivate(signedIn.context)).resolves.toBe(true);
    expect(signedIn.request.identity).toEqual(active);
  });
});
