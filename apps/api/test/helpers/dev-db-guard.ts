const DEV_PROJECT_REF = 'lbxwayciquyjskufsyjv';
const PROD_PROJECT_REF = 'eblintpbhbzmifkswgxd';

const DIRECT_HOST_PATTERN = /^db\.([a-z0-9-]+)\.supabase\.(?:co|in|red)$/;
const POOLER_HOST_PATTERN = /^[a-z0-9-]+\.pooler\.supabase\.com$/;
const POOLER_USER_PATTERN = /^[a-z0-9_]+\.([a-z0-9-]+)$/;

/**
 * Extracts the Supabase project ref strictly from the parsed host and pooler
 * username (never from passwords, pathnames, or query substrings), failing
 * closed when missing, malformed, or targeting production.
 */
export function assertDevelopmentDatabaseUrl(
  rawUrl: string | undefined,
  envName: string,
): URL {
  const trimmed = rawUrl?.trim() ?? '';
  if (!trimmed) {
    throw new Error(`${envName} is required for development database tests`);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${envName} must be a valid PostgreSQL connection URL`);
  }

  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    throw new Error(`${envName} must use postgres:// or postgresql:// protocol`);
  }

  if (['host', 'hostaddr', 'user', 'port'].some((key) => parsed.searchParams.has(key))) {
    throw new Error(`${envName} must not override its connection target through query parameters`);
  }

  const hostname = parsed.hostname.toLowerCase();
  const username = decodeURIComponent(parsed.username ?? '');

  if (
    hostname.includes(PROD_PROJECT_REF) ||
    username.includes(PROD_PROJECT_REF)
  ) {
    throw new Error(
      `Refusing to run: ${envName} targets production project ${PROD_PROJECT_REF}`,
    );
  }

  const directMatch = DIRECT_HOST_PATTERN.exec(hostname);
  const directRef = directMatch?.[1] ?? null;

  let poolerRef: string | null = null;
  if (POOLER_HOST_PATTERN.test(hostname)) {
    const userMatch = POOLER_USER_PATTERN.exec(username);
    poolerRef = userMatch?.[1] ?? null;
  }

  if (directRef && poolerRef && directRef !== poolerRef) {
    throw new Error(
      `Refusing to run: ${envName} host/username project mismatch`,
    );
  }

  const projectRef = directRef ?? poolerRef;
  if (projectRef !== DEV_PROJECT_REF) {
    throw new Error(
      `Refusing to run: ${envName} does not identify development project ${DEV_PROJECT_REF}`,
    );
  }

  return parsed;
}

/**
 * Validates both runtime (`DATABASE_URL`) and privileged (`DIRECT_URL`)
 * connection strings fail-closed before any Prisma client is constructed.
 */
export function assertDevelopmentDatabasePair(input: {
  databaseUrl: string | undefined;
  directUrl: string | undefined;
}): { databaseUrl: URL; directUrl: URL } {
  const databaseUrl = assertDevelopmentDatabaseUrl(
    input.databaseUrl,
    'DATABASE_URL',
  );
  const directUrl = assertDevelopmentDatabaseUrl(
    input.directUrl,
    'DIRECT_URL',
  );
  return { databaseUrl, directUrl };
}
