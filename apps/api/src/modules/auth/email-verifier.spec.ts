import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import { ForbiddenException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EmailVerifier } from './email-verifier.js';

const subject = '11111111-1111-4111-8111-111111111111';
let server: Server;
let client: SupabaseClient;
let verifier: EmailVerifier;
let requestCount = 0;

beforeAll(async () => {
  server = createServer((request, response) => {
    requestCount += 1;
    const token = request.headers.authorization?.replace('Bearer ', '');
    if (token === 'offline') {
      response.writeHead(503, { 'content-type': 'application/json' }).end('{}');
      return;
    }
    if (token === 'invalid') {
      response.writeHead(401, { 'content-type': 'application/json' }).end('{}');
      return;
    }
    response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
      id: token === 'other' ? '22222222-2222-4222-8222-222222222222' : subject,
      email_confirmed_at: token === 'unconfirmed' ? null : '2026-11-29T00:00:00Z',
      aud: 'authenticated', role: 'authenticated', created_at: '2026-11-29T00:00:00Z',
      app_metadata: {}, user_metadata: {},
    }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server did not bind');
  client = createClient(`http://127.0.0.1:${address.port}`, 'synthetic-publishable-key', {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  verifier = new EmailVerifier(client);
});

beforeEach(() => {
  requestCount = 0;
});

afterAll(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

describe('EmailVerifier', () => {
  it('accepts a confirmed email only for the verified subject', async () => {
    await expect(verifier.assertVerified('confirmed', subject)).resolves.toBeUndefined();
  });

  it('caches verified (token, subject) pairs until TTL expires and never caches failures', async () => {
    let clockMs = 1_000;
    const cachedVerifier = new EmailVerifier(client, {
      cacheTtlMs: 60_000,
      now: () => clockMs,
    });

    await expect(cachedVerifier.assertVerified('confirmed-cache', subject)).resolves.toBeUndefined();
    expect(requestCount).toBe(1);

    // Repeat within TTL hits cache without calling Supabase Auth again.
    clockMs += 30_000;
    await expect(cachedVerifier.assertVerified('confirmed-cache', subject)).resolves.toBeUndefined();
    expect(requestCount).toBe(1);

    // Different token or subject never hits cache.
    await expect(cachedVerifier.assertVerified('confirmed-other-token', subject)).resolves.toBeUndefined();
    expect(requestCount).toBe(2);

    // Expired entry re-verifies against Supabase Auth.
    clockMs += 35_000;
    await expect(cachedVerifier.assertVerified('confirmed-cache', subject)).resolves.toBeUndefined();
    expect(requestCount).toBe(3);

    // Failures are never cached.
    await expect(cachedVerifier.assertVerified('unconfirmed', subject)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(cachedVerifier.assertVerified('unconfirmed', subject)).rejects.toBeInstanceOf(ForbiddenException);
    expect(requestCount).toBe(5);
  });

  it('disables caching when cacheTtlMs is 0', async () => {
    const noCacheVerifier = new EmailVerifier(client, { cacheTtlMs: 0 });
    await expect(noCacheVerifier.assertVerified('confirmed-nocache', subject)).resolves.toBeUndefined();
    await expect(noCacheVerifier.assertVerified('confirmed-nocache', subject)).resolves.toBeUndefined();
    expect(requestCount).toBe(2);
  });

  it('rejects an unconfirmed email', async () => {
    await expect(verifier.assertVerified('unconfirmed', subject)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects a different subject and invalid credentials', async () => {
    await expect(verifier.assertVerified('other', subject)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(verifier.assertVerified('invalid', subject)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('fails closed when Supabase Auth is unavailable', async () => {
    await expect(verifier.assertVerified('offline', subject)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
