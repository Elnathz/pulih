import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isProtectedPath, PROTECTED_PREFIXES } from "@/lib/protected-routes";
import { resolveRequestOrigin } from "@/lib/request-origin";
import { readSupabaseEnv } from "@/lib/supabase/env";

export { isProtectedPath, PROTECTED_PREFIXES };

export function loginRedirectUrl(request: NextRequest): URL {
  const url = new URL("/login", resolveRequestOrigin(request));
  // Only the path and query, never a full URL: the `lanjut` value is echoed
  // back into a redirect by the login page, so an absolute URL would be an
  // open-redirect primitive.
  url.searchParams.set("sesi", "kedaluwarsa");
  url.searchParams.set("lanjut", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return url;
}

/**
 * Refreshes the Supabase session cookie and blocks unauthenticated renders of
 * protected routes (WBS 1.9).
 *
 * This is UX, not authorization: the API re-verifies every token (AGENTS 0.5,
 * TDD 3.1). Never rely on this alone.
 *
 * With no public env configured the gate is skipped rather than fatal, so a
 * missing key degrades to the previous behaviour instead of breaking every
 * route (AGENTS 9 — report the gap, do not pretend it is handled).
 */
export async function middleware(request: NextRequest) {
  const env = readSupabaseEnv();
  if (!env) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // getUser() validates the token against Supabase; getSession() only decodes
  // the cookie and must not be trusted for a gate.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(request.nextUrl.pathname)) {
    return NextResponse.redirect(loginRedirectUrl(request));
  }

  return response;
}

export const config = {
  // Skip Next internals and static assets; the rest is cheap enough.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};