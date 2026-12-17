import { describe, expect, it } from 'vitest';
import {
  assertDevelopmentDatabasePair,
  assertDevelopmentDatabaseUrl,
} from './helpers/dev-db-guard.js';

const DEV_RUNTIME_POOLER =
  'postgresql://pulih_runtime.lbxwayciquyjskufsyjv:secret@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres';
const DEV_DIRECT_POOLER =
  'postgresql://postgres.lbxwayciquyjskufsyjv:secret@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres';
const DEV_DIRECT_HOST =
  'postgresql://postgres:secret@db.lbxwayciquyjskufsyjv.supabase.co:5432/postgres';
const PROD_RUNTIME_POOLER =
  'postgresql://pulih_runtime.eblintpbhbzmifkswgxd:secret@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres';
const PROD_DIRECT_POOLER =
  'postgresql://postgres.eblintpbhbzmifkswgxd:secret@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres';
const PROD_DIRECT_HOST =
  'postgresql://postgres:secret@db.eblintpbhbzmifkswgxd.supabase.co:5432/postgres';

describe('assertDevelopmentDatabasePair fail-closed guard', () => {
  it('accepts valid pulih-development pooler and direct connection pairs', () => {
    expect(() =>
      assertDevelopmentDatabasePair({
        databaseUrl: DEV_RUNTIME_POOLER,
        directUrl: DEV_DIRECT_POOLER,
      }),
    ).not.toThrow();

    expect(() =>
      assertDevelopmentDatabasePair({
        databaseUrl: DEV_RUNTIME_POOLER,
        directUrl: DEV_DIRECT_HOST,
      }),
    ).not.toThrow();
  });

  it('rejects runtime=dev combined with direct=prod (pooler or direct host)', () => {
    expect(() =>
      assertDevelopmentDatabasePair({
        databaseUrl: DEV_RUNTIME_POOLER,
        directUrl: PROD_DIRECT_POOLER,
      }),
    ).toThrow(/DIRECT_URL/);

    expect(() =>
      assertDevelopmentDatabasePair({
        databaseUrl: DEV_RUNTIME_POOLER,
        directUrl: PROD_DIRECT_HOST,
      }),
    ).toThrow(/DIRECT_URL/);
  });

  it('rejects runtime=prod combined with direct=dev', () => {
    expect(() =>
      assertDevelopmentDatabasePair({
        databaseUrl: PROD_RUNTIME_POOLER,
        directUrl: DEV_DIRECT_POOLER,
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it.each([
    [DEV_DIRECT_HOST, 'host=db.eblintpbhbzmifkswgxd.supabase.co'],
    [DEV_DIRECT_POOLER, '%75ser=postgres.eblintpbhbzmifkswgxd'],
    [DEV_DIRECT_POOLER, 'port=6543'],
  ])('rejects query overrides for an otherwise valid development URL', (url, query) => {
    expect(() => assertDevelopmentDatabaseUrl(`${url}?${query}`, 'DIRECT_URL')).toThrow(/DIRECT_URL/);
  });

  it('rejects missing, malformed, unknown-project, or substring-spoofed URLs', () => {
    expect(() =>
      assertDevelopmentDatabasePair({
        databaseUrl: DEV_RUNTIME_POOLER,
        directUrl: '',
      }),
    ).toThrow(/DIRECT_URL/);

    expect(() =>
      assertDevelopmentDatabaseUrl('not-a-url', 'DIRECT_URL'),
    ).toThrow(/DIRECT_URL/);

    expect(() =>
      assertDevelopmentDatabaseUrl(
        'postgresql://postgres:lbxwayciquyjskufsyjv@localhost:5432/lbxwayciquyjskufsyjv?project=lbxwayciquyjskufsyjv',
        'DIRECT_URL',
      ),
    ).toThrow(/DIRECT_URL/);

    expect(() =>
      assertDevelopmentDatabaseUrl(
        'postgresql://postgres.eblintpbhbzmifkswgxd:lbxwayciquyjskufsyjv@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?app=lbxwayciquyjskufsyjv',
        'DIRECT_URL',
      ),
    ).toThrow(/DIRECT_URL/);

    expect(() =>
      assertDevelopmentDatabaseUrl(
        'postgresql://postgres.otherprojectref:secret@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres',
        'DATABASE_URL',
      ),
    ).toThrow(/DATABASE_URL/);
  });
});
