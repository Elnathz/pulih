import { ServiceUnavailableException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { PrismaService, readDatabasePoolConfig } from './prisma.service.js';

describe('readDatabasePoolConfig & PrismaService', () => {
  it('uses safe defaults when optional pool env vars are unset', () => {
    expect(
      readDatabasePoolConfig({
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/pulih',
      }),
    ).toEqual({
      connectionString: 'postgresql://user:pass@localhost:5432/pulih',
      max: 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
  });

  it('accepts valid bounded pool overrides', () => {
    expect(
      readDatabasePoolConfig({
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/pulih',
        DATABASE_POOL_MAX: '25',
        DATABASE_POOL_IDLE_TIMEOUT_MS: '15000',
        DATABASE_POOL_CONNECTION_TIMEOUT_MS: '5000',
      }),
    ).toEqual({
      connectionString: 'postgresql://user:pass@localhost:5432/pulih',
      max: 25,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 5_000,
    });
  });

  it('rejects missing DATABASE_URL or out-of-range pool settings', () => {
    expect(() => readDatabasePoolConfig({})).toThrow();
    expect(() =>
      readDatabasePoolConfig({
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/pulih',
        DATABASE_POOL_MAX: '0',
      }),
    ).toThrow();
    expect(() =>
      readDatabasePoolConfig({
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/pulih',
        DATABASE_POOL_MAX: '51',
      }),
    ).toThrow();
    expect(() =>
      readDatabasePoolConfig({
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/pulih',
        DATABASE_POOL_MAX: '20abc',
      }),
    ).toThrow();
  });

  it('fails closed with ServiceUnavailableException when pool config is invalid', () => {
    const prevUrl = process.env.DATABASE_URL;
    const prevMax = process.env.DATABASE_POOL_MAX;
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/pulih';
    process.env.DATABASE_POOL_MAX = 'invalid';
    try {
      const service = new PrismaService();
      expect(() => service.getClient()).toThrow(ServiceUnavailableException);
    } finally {
      if (prevUrl === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevUrl;
      if (prevMax === undefined) delete process.env.DATABASE_POOL_MAX;
      else process.env.DATABASE_POOL_MAX = prevMax;
    }
  });
});
