import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { resolveRequestOrigin } from "@/lib/request-origin";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { resolveContinueTarget } from "@/lib/supabase/redirect";

const ALLOWED_OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (ALLOWED_OTP_TYPES as readonly string[]).includes(value);
}

export interface CallbackSupabaseClient {
  auth: {
    exchangeCodeForSession(code: string): Promise<{ error: unknown | null }>;
    verifyOtp(params: {
      token_hash: string;
      type: EmailOtpType;
    }): Promise<{ error: unknown | null }>;
  };
}

export type CallbackClientFactory = (
  url: string,
  publishableKey: string,
  cookies: {
    getAll: () => Array<{ name: string; value: string }>;
    setAll: (
      items: Array<{ name: string; value: string; options?: CookieOptions }>,
    ) => void;
  },
) => CallbackSupabaseClient;

function defaultClientFactory(
  url: string,
  publishableKey: string,
  cookies: Parameters<CallbackClientFactory>[2],
): CallbackSupabaseClient {
  return createServerClient(url, publishableKey, { cookies });
}

/**
 * Exchanges a Supabase PKCE `code` or email `token_hash` for cookie-backed
 * session tokens, then redirects only to a safe relative destination.
 */
export async function handleAuthCallback(
  request: NextRequest,
  clientFactory: CallbackClientFactory = defaultClientFactory,
): Promise<NextResponse> {
  const env = readSupabaseEnv();
  const origin = resolveRequestOrigin(request);

  if (!env) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next");
  const authError = searchParams.get("error");

  const defaultSuccessTarget =
    type === "recovery" ? "/atur-ulang-password" : "/dashboard";
  const successPath = resolveContinueTarget(next, defaultSuccessTarget);
  const isRecoveryFlow =
    type === "recovery" || successPath.startsWith("/atur-ulang-password");
  const failurePath = isRecoveryFlow
    ? "/atur-ulang-password?tautan=kedaluwarsa"
    : "/verifikasi-email?tautan=kedaluwarsa";

  if (authError) {
    return NextResponse.redirect(new URL(failurePath, origin));
  }

  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: CookieOptions;
  }> = [];

  const supabase = clientFactory(env.url, env.publishableKey, {
    getAll: () =>
      request.cookies
        .getAll()
        .map(({ name, value }) => ({ name, value })),
    setAll: (items) => {
      for (const item of items) {
        request.cookies.set(item.name, item.value);
        pendingCookies.push(item);
      }
    },
  });

  let verified = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    verified = !error;
  } else if (tokenHash && isEmailOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    verified = !error;
  }

  const destination = new URL(verified ? successPath : failurePath, origin);
  const response = NextResponse.redirect(destination);
  if (verified) {
    for (const { name, value, options } of pendingCookies) {
      response.cookies.set(name, value, options);
    }
  }
  return response;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  return handleAuthCallback(request);
}
