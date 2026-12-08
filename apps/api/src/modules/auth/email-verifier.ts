import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ForbiddenException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

export interface EmailVerifierOptions {
  cacheTtlMs?: number;
  maxCacheEntries?: number;
  now?: () => number;
}

const DEFAULT_CACHE_TTL_MS = 60_000;
const DEFAULT_MAX_CACHE_ENTRIES = 5_000;

export class EmailVerifier {
  private readonly cacheTtlMs: number;
  private readonly maxCacheEntries: number;
  private readonly now: () => number;
  private readonly verifiedCache = new Map<string, number>();

  constructor(
    private readonly client: SupabaseClient,
    options: EmailVerifierOptions = {},
  ) {
    this.cacheTtlMs = options.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.maxCacheEntries = options.maxCacheEntries ?? DEFAULT_MAX_CACHE_ENTRIES;
    this.now = options.now ?? (() => Date.now());
  }

  private buildCacheKey(token: string, subject: string): string {
    return createHash('sha256')
      .update(token)
      .update('\0')
      .update(subject)
      .digest('hex');
  }

  private pruneCache(currentMs: number): void {
    for (const [key, expiresAt] of this.verifiedCache) {
      if (expiresAt <= currentMs) {
        this.verifiedCache.delete(key);
      }
    }
    while (this.verifiedCache.size >= this.maxCacheEntries) {
      const oldestKey = this.verifiedCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.verifiedCache.delete(oldestKey);
    }
  }

  async assertVerified(token: string, subject: string): Promise<void> {
    const currentMs = this.now();
    const cacheKey =
      this.cacheTtlMs > 0 ? this.buildCacheKey(token, subject) : null;

    if (cacheKey !== null) {
      const cachedExpiry = this.verifiedCache.get(cacheKey);
      if (cachedExpiry !== undefined) {
        if (cachedExpiry > currentMs) {
          return;
        }
        this.verifiedCache.delete(cacheKey);
      }
    }

    let result: Awaited<ReturnType<SupabaseClient['auth']['getUser']>>;
    try {
      result = await this.client.auth.getUser(token);
    } catch {
      throw new ServiceUnavailableException();
    }
    if (result.error) {
      if (result.error.status === 401 || result.error.status === 403) throw new UnauthorizedException();
      throw new ServiceUnavailableException();
    }
    if (!result.data.user || result.data.user.id !== subject) throw new UnauthorizedException();
    if (!result.data.user.email_confirmed_at) throw new ForbiddenException();

    if (cacheKey !== null) {
      if (this.verifiedCache.size >= this.maxCacheEntries) {
        this.pruneCache(currentMs);
      }
      this.verifiedCache.set(cacheKey, currentMs + this.cacheTtlMs);
    }
  }
}
