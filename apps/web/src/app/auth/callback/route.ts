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

function readField(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

interface CallbackPaths {
  successPath: string;
  failurePath: string;
  incompletePath: string;
}

function resolveCallbackPaths(
  type: string | null,
  next: string | null,
): CallbackPaths {
  // A confirmed signup has no profile yet, so /dashboard would mount, get
  // `409 PROFILE_SETUP_REQUIRED`, and bounce to /onboarding. Land on
  // /onboarding instead: it renders the profile step, or forwards to the
  // continue target once the profile and consents already exist.
  const defaultSuccessTarget =
    type === "recovery"
      ? "/atur-ulang-password"
      : type === "signup" || type === "email"
        ? "/onboarding"
        : "/dashboard";
  const successPath = resolveContinueTarget(next, defaultSuccessTarget);
  const isRecoveryFlow =
    type === "recovery" || successPath.startsWith("/atur-ulang-password");
  const base = isRecoveryFlow ? "/atur-ulang-password" : "/verifikasi-email";
  return {
    successPath,
    failurePath: `${base}?tautan=kedaluwarsa`,
    incompletePath: `${base}?tautan=tidak-lengkap`,
  };
}

/**
 * Where a failed or cancelled Google hop returns. The email-link pages
 * ("verification link expired") are wrong for OAuth: the person never had a
 * verification link. Send them back to /login with a matching flag, keeping a
 * safe continuation target when the button supplied one.
 */
function oauthFailurePath(error: string | null, next: string | null): string {
  const params = new URLSearchParams();
  params.set("masuk", error === "access_denied" ? "batal" : "gagal");
  const safeNext = resolveContinueTarget(next, "");
  if (safeNext) params.set("lanjut", safeNext);
  return `/login?${params.toString()}`;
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
 * Rejects cross-site form posts to the confirmation endpoint. A browser adds
 * `Origin` (and `Sec-Fetch-Site`) to POSTs; anything explicitly cross-origin is
 * refused. A POST with neither header did not come from a normal same-origin
 * form, so it is refused too: a non-browser client has no ambient cookies to
 * abuse, so there is no legitimate reason to reach `verifyOtp` without them.
 */
export function isSameOriginPost(request: NextRequest, origin: string): boolean {
  const site = request.headers.get("sec-fetch-site");
  const requestOrigin = request.headers.get("origin");
  if (site === null && requestOrigin === null) return false;
  if (site !== null && site !== "same-origin") return false;
  if (requestOrigin !== null && requestOrigin !== origin) return false;
  return true;
}

function createCallbackClient(
  request: NextRequest,
  env: { url: string; publishableKey: string },
  clientFactory: CallbackClientFactory,
): {
  supabase: CallbackSupabaseClient;
  pendingCookies: Array<{ name: string; value: string; options?: CookieOptions }>;
} {
  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: CookieOptions;
  }> = [];
  const supabase = clientFactory(env.url, env.publishableKey, {
    getAll: () =>
      request.cookies.getAll().map(({ name, value }) => ({ name, value })),
    setAll: (items) => {
      for (const item of items) {
        request.cookies.set(item.name, item.value);
        pendingCookies.push(item);
      }
    },
  });
  return { supabase, pendingCookies };
}

function applyCookies(
  response: NextResponse,
  cookies: Array<{ name: string; value: string; options?: CookieOptions }>,
): NextResponse {
  for (const { name, value, options } of cookies) {
    response.cookies.set(name, value, options);
  }
  return response;
}

/**
 * Redirects without letting any cache keep the answer. `GET` sends the
 * `token_hash` on to `/konfirmasi`, and `POST` sets the session cookie, so a
 * cached redirect would replay a single-use token or a stale session.
 */
function redirectTo(
  origin: string,
  target: string | URL,
  status: 303 | 307 = 307,
): NextResponse {
  const response = NextResponse.redirect(new URL(target, origin), status);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

/**
 * Handles `GET /auth/callback`.
 *
 * A PKCE `code` (OAuth / magic link with verifier) is exchanged here as before.
 * An email `token_hash` is **never** consumed on GET: email clients and link
 * scanners prefetch URLs, and a single-use token burnt that way leaves the real
 * tab with `otp_expired` (issue #44). Instead the token is forwarded to
 * `/konfirmasi`, where a human click issues the `POST` that actually verifies.
 */
export async function handleAuthCallback(
  request: NextRequest,
  clientFactory: CallbackClientFactory = defaultClientFactory,
): Promise<NextResponse> {
  const env = readSupabaseEnv();
  const origin = resolveRequestOrigin(request);

  if (!env) {
    return redirectTo(origin, "/login");
  }

  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next");
  const authError = searchParams.get("error");
  const isOauth = searchParams.get("alur") === "oauth";

  const paths = resolveCallbackPaths(type, next);

  if (authError) {
    return redirectTo(
      origin,
      isOauth ? oauthFailurePath(authError, next) : paths.failurePath,
    );
  }

  if (!code && isOauth) {
    return redirectTo(origin, oauthFailurePath(null, next));
  }

  if (tokenHash && isEmailOtpType(type)) {
    const confirm = new URL("/konfirmasi", origin);
    confirm.searchParams.set("token_hash", tokenHash);
    confirm.searchParams.set("type", type);
    confirm.searchParams.set("next", paths.successPath);
    return redirectTo(origin, confirm);
  }

  if (!code) {
    return redirectTo(origin, paths.incompletePath);
  }

  const { supabase, pendingCookies } = createCallbackClient(
    request,
    env,
    clientFactory,
  );
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  const failureTarget = isOauth
    ? oauthFailurePath(null, next)
    : paths.failurePath;
  const destination = new URL(
    error ? failureTarget : paths.successPath,
    origin,
  );
  const response = redirectTo(origin, destination);
  if (!error) applyCookies(response, pendingCookies);
  return response;
}

/**
 * Handles `POST /auth/callback`, the only place a `token_hash` may be consumed.
 * Bound to the confirmation form on `/konfirmasi`; the same-origin check stops
 * a third-party page from replaying a captured token.
 */
export async function handleAuthCallbackPost(
  request: NextRequest,
  clientFactory: CallbackClientFactory = defaultClientFactory,
): Promise<NextResponse> {
  const env = readSupabaseEnv();
  const origin = resolveRequestOrigin(request);

  if (!env) {
    return redirectTo(origin, "/login", 303);
  }

  if (!isSameOriginPost(request, origin)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  let form: FormData | null = null;
  try {
    form = await request.formData();
  } catch {
    form = null;
  }
  const tokenHash = readField(form?.get("token_hash") ?? null);
  const type = readField(form?.get("type") ?? null);
  const next = readField(form?.get("next") ?? null);

  const paths = resolveCallbackPaths(type, next);

  if (!tokenHash || !isEmailOtpType(type)) {
    return redirectTo(origin, paths.incompletePath, 303);
  }

  const { supabase, pendingCookies } = createCallbackClient(
    request,
    env,
    clientFactory,
  );
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });

  const destination = new URL(
    error ? paths.failurePath : paths.successPath,
    origin,
  );
  const response = redirectTo(origin, destination, 303);
  if (!error) applyCookies(response, pendingCookies);
  return response;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  return handleAuthCallback(request);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleAuthCallbackPost(request);
}
