import type { SupabaseClient } from '@supabase/supabase-js';
import { ForbiddenException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

export class EmailVerifier {
  constructor(private readonly client: SupabaseClient) {}

  async assertVerified(token: string, subject: string): Promise<void> {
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
  }
}
