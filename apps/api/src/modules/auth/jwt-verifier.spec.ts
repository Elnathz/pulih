import { createServer, type Server } from 'node:http';
import { once } from 'node:events';
import { UnauthorizedException, ServiceUnavailableException } from '@nestjs/common';
import { exportJWK, generateKeyPair, SignJWT, type JWK } from 'jose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { JwtVerifier } from './jwt-verifier.js';

const issuer = 'https://issuer.example.test/auth/v1';
const audience = 'authenticated';
const subject = '11111111-1111-4111-8111-111111111111';
let server: Server;
let verifier: JwtVerifier;
let privateKey: CryptoKey;
let publicJwk: JWK;
let jwksUrl: URL;
let requests = 0;

beforeAll(async () => {
  const keys = await generateKeyPair('ES256');
  privateKey = keys.privateKey;
  publicJwk = { ...(await exportJWK(keys.publicKey)), kid: 'test-key', alg: 'ES256', use: 'sig' };
  server = createServer((request, response) => {
    requests++;
    if (request.url === '/unavailable') {
      response.writeHead(503).end();
      return;
    }
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ keys: [publicJwk] }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server did not bind');
  jwksUrl = new URL(`http://127.0.0.1:${address.port}/jwks`);
  verifier = new JwtVerifier({ issuer, audience, jwksUrl });
});

afterAll(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function makeToken(overrides: { iss?: string; aud?: string; sub?: string; exp?: string; kid?: string } = {}) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: overrides.kid ?? 'test-key' })
    .setIssuer(overrides.iss ?? issuer)
    .setAudience(overrides.aud ?? audience)
    .setSubject(overrides.sub ?? subject)
    .setExpirationTime(overrides.exp ?? '5m')
    .sign(privateKey);
}

describe('JwtVerifier', () => {
  it('returns the verified subject and token expiry for a valid signed token', async () => {
    const before = Date.now();
    const result = await verifier.verify(await makeToken({ exp: '5m' }));
    expect(result.authUserId).toBe(subject);
    expect(result.expiresAt).toBeInstanceOf(Date);
    // jose floors `exp` to whole seconds, so compare against the same window.
    expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 4 * 60_000);
    expect(result.expiresAt.getTime()).toBeLessThanOrEqual(before + 5 * 60_000 + 1_000);
  });

  it.each([
    { exp: '1s ago' },
    { iss: 'https://wrong.example.test' },
    { aud: 'different' },
    { sub: 'not-a-uuid' },
    { kid: 'unknown' },
  ])('rejects invalid token claims or signing key', async (overrides) => {
    await expect(verifier.verify(await makeToken(overrides))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects malformed tokens', async () => {
    await expect(verifier.verify('not.a.jwt')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token signed by a different key with the same key ID', async () => {
    const other = await generateKeyPair('ES256');
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
      .setIssuer(issuer).setAudience(audience).setSubject(subject).setExpirationTime('5m')
      .sign(other.privateKey);
    await expect(verifier.verify(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects tokens without an expiration or subject', async () => {
    const base = () => new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: 'test-key' })
      .setIssuer(issuer).setAudience(audience);
    await expect(verifier.verify(await base().setSubject(subject).sign(privateKey)))
      .rejects.toBeInstanceOf(UnauthorizedException);
    await expect(verifier.verify(await base().setExpirationTime('5m').sign(privateKey)))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('reuses cached keys without fetching JWKS for every valid request', async () => {
    const before = requests;
    await verifier.verify(await makeToken());
    await verifier.verify(await makeToken());
    expect(requests).toBe(before);
  });

  it('fetches rotated keys after the JWKS cooldown', async () => {
    const rotated = await generateKeyPair('ES256');
    const previous = publicJwk;
    publicJwk = { ...(await exportJWK(rotated.publicKey)), kid: 'rotated', alg: 'ES256', use: 'sig' };
    try {
      const token = await new SignJWT({})
        .setProtectedHeader({ alg: 'ES256', kid: 'rotated' })
        .setIssuer(issuer).setAudience(audience).setSubject(subject).setExpirationTime('5m')
        .sign(rotated.privateKey);
      vi.setSystemTime(Date.now() + 31_000);
      await expect(verifier.verify(token)).resolves.toMatchObject({ authUserId: subject });
    } finally {
      vi.useRealTimers();
      publicJwk = previous;
    }
  });

  it('reports JWKS unavailability without accepting a token', async () => {
    const offline = new JwtVerifier({ issuer, audience, jwksUrl: new URL('/unavailable', jwksUrl) });
    await expect(offline.verify(await makeToken())).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
