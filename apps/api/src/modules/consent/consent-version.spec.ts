import { ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { assertCurrentConsentVersion, listOptionalConsentVersions } from './consent-version.js';

describe('assertCurrentConsentVersion', () => {
  it('accepts only the server-configured current version', () => {
    expect(() => assertCurrentConsentVersion('privacy', 'v2', '{"privacy":"v2"}')).not.toThrow();
    expect(() => assertCurrentConsentVersion('privacy', 'v1', '{"privacy":"v2"}'))
      .toThrow(UnprocessableEntityException);
  });

  it('accepts the same version that the document catalog exposes', () => {
    const config = '{"privacy":{"version":"v2","documentUrl":"https://example.test/privacy/v2"}}';
    expect(() => assertCurrentConsentVersion('privacy', 'v2', config)).not.toThrow();
    expect(() => assertCurrentConsentVersion('privacy', 'v1', config)).toThrow(UnprocessableEntityException);
  });

  it.each([undefined, '', '{}', 'not-json', '[]', '{"privacy":""}'])
  ('fails closed if the current version is not configured', (config) => {
    expect(() => assertCurrentConsentVersion('privacy', 'v1', config)).toThrow(ServiceUnavailableException);
  });
});

describe('listOptionalConsentVersions', () => {
  it('returns an empty list when optional versions are absent or config is unset', () => {
    expect(listOptionalConsentVersions(undefined)).toEqual([]);
    expect(listOptionalConsentVersions('')).toEqual([]);
    expect(listOptionalConsentVersions('not-json')).toEqual([]);
    expect(listOptionalConsentVersions('{"terms":"v1","privacy":"v1"}')).toEqual([]);
  });

  it('returns only configured optional purposes without exposing required or invalid entries', () => {
    const config = JSON.stringify({
      terms: { version: 't1', documentUrl: 'https://example.test/terms' },
      privacy: { version: 'p1', documentUrl: 'https://example.test/privacy' },
      intervention: '2026-12-01-v1',
      notifications: { version: 'n1', documentUrl: 'https://example.test/notif' },
      screening: '',
      unknown_purpose: 'x1',
    });
    expect(listOptionalConsentVersions(config)).toEqual([
      { purpose: 'intervention', version: '2026-12-01-v1' },
      { purpose: 'notifications', version: 'n1', documentUrl: 'https://example.test/notif' },
    ]);
  });
});
