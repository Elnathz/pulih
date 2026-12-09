import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';
import { readAuthConfig } from './auth-config.js';
import { EmailVerifier } from './email-verifier.js';
import { JwtVerifier } from './jwt-verifier.js';

const DEFAULT_EMAIL_VERIFIER_CACHE_TTL_MS = 60_000;
const MAX_EMAIL_VERIFIER_CACHE_TTL_MS = 300_000;

function readEmailVerifierCacheTtlMs(env: NodeJS.ProcessEnv): number {
  const raw = env.EMAIL_VERIFIER_CACHE_TTL_MS;
  if (raw === undefined || raw.trim() === '') {
    return DEFAULT_EMAIL_VERIFIER_CACHE_TTL_MS;
  }
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new Error('Invalid email verifier cache TTL');
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < 0 ||
    parsed > MAX_EMAIL_VERIFIER_CACHE_TTL_MS
  ) {
    throw new Error('Email verifier cache TTL out of bounds');
  }
  return parsed;
}

@Injectable()
export class AuthRuntime {
  private jwt?: JwtVerifier;
  private email?: EmailVerifier;

  private initialize(): void {
    if (this.jwt && this.email) return;
    try {
      const config = readAuthConfig(process.env);
      const cacheTtlMs = readEmailVerifierCacheTtlMs(process.env);
      const supabase = createClient(config.supabaseUrl, config.publishableKey, {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
        global: {
          fetch: (input, init) => fetch(input, {
            ...init,
            signal: init?.signal
              ? AbortSignal.any([init.signal, AbortSignal.timeout(5000)])
              : AbortSignal.timeout(5000),
          }),
        },
      });
      this.jwt = new JwtVerifier(config);
      this.email = new EmailVerifier(supabase, { cacheTtlMs });
    } catch {
      throw new ServiceUnavailableException();
    }
  }

  async verify(token: string): Promise<{ authUserId: string; expiresAt: Date }> {
    this.initialize();
    return this.jwt!.verify(token);
  }

  async assertEmailVerified(token: string, subject: string): Promise<void> {
    this.initialize();
    await this.email!.assertVerified(token, subject);
  }
}
