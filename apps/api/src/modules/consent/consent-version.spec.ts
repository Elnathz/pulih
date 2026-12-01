import { ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { assertCurrentConsentVersion } from './consent-version.js';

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
