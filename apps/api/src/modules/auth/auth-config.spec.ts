import { describe, expect, it } from 'vitest';
import { readAuthConfig } from './auth-config.js';

const valid = {
  SUPABASE_URL: 'https://project.example.test',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_synthetic',
  SUPABASE_JWKS_URL: 'https://project.example.test/auth/v1/.well-known/jwks.json',
  JWT_ISSUER: 'https://project.example.test/auth/v1',
  JWT_AUDIENCE: 'authenticated',
};

describe('readAuthConfig', () => {
  it('accepts a consistent HTTPS configuration', () => {
    expect(readAuthConfig(valid)).toMatchObject({ issuer: valid.JWT_ISSUER, audience: 'authenticated' });
  });

  it.each([
    { ...valid, SUPABASE_PUBLISHABLE_KEY: '' },
    { ...valid, JWT_AUDIENCE: '' },
    { ...valid, SUPABASE_URL: 'http://project.example.test' },
    { ...valid, SUPABASE_JWKS_URL: 'https://other.example.test/auth/v1/.well-known/jwks.json' },
    { ...valid, SUPABASE_JWKS_URL: 'https://project.example.test/other' },
    { ...valid, JWT_ISSUER: 'https://other.example.test/auth/v1' },
  ])('rejects missing, insecure, or inconsistent configuration', (input) => {
    expect(() => readAuthConfig(input)).toThrow('Invalid authentication configuration');
  });
});
