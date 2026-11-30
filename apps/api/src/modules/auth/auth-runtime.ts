import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';
import { readAuthConfig } from './auth-config.js';
import { EmailVerifier } from './email-verifier.js';
import { JwtVerifier } from './jwt-verifier.js';

@Injectable()
export class AuthRuntime {
  private jwt?: JwtVerifier;
  private email?: EmailVerifier;

  private initialize(): void {
    if (this.jwt && this.email) return;
    try {
      const config = readAuthConfig(process.env);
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
      this.email = new EmailVerifier(supabase);
    } catch {
      throw new ServiceUnavailableException();
    }
  }

  async verify(token: string): Promise<{ authUserId: string }> {
    this.initialize();
    return this.jwt!.verify(token);
  }

  async assertEmailVerified(token: string, subject: string): Promise<void> {
    this.initialize();
    await this.email!.assertVerified(token, subject);
  }
}
