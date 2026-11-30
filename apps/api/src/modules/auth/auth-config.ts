export interface AuthConfig {
  supabaseUrl: string;
  publishableKey: string;
  issuer: string;
  audience: string;
  jwksUrl: URL;
}

export function readAuthConfig(env: NodeJS.ProcessEnv): AuthConfig {
  try {
    const supabaseUrl = new URL(env.SUPABASE_URL ?? '');
    const jwksUrl = new URL(env.SUPABASE_JWKS_URL ?? '');
    const issuerUrl = new URL(env.JWT_ISSUER ?? '');
    const publishableKey = env.SUPABASE_PUBLISHABLE_KEY ?? '';
    const audience = env.JWT_AUDIENCE ?? '';
    if (
      supabaseUrl.protocol !== 'https:' ||
      supabaseUrl.username || supabaseUrl.password || supabaseUrl.search || supabaseUrl.hash ||
      supabaseUrl.pathname !== '/' ||
      jwksUrl.href !== `${supabaseUrl.origin}/auth/v1/.well-known/jwks.json` ||
      issuerUrl.href !== `${supabaseUrl.origin}/auth/v1` ||
      !publishableKey.startsWith('sb_publishable_') || !audience.trim()
    ) {
      throw new Error();
    }
    return {
      supabaseUrl: supabaseUrl.origin,
      publishableKey,
      issuer: issuerUrl.href,
      audience,
      jwksUrl,
    };
  } catch {
    throw new Error('Invalid authentication configuration');
  }
}
