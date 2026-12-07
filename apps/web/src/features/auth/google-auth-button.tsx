"use client";

import * as React from "react";
import { GoogleMark } from "@/components/shared/google-mark";
import { Button } from "@/components/ui/button";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_UNAVAILABLE_MESSAGE, authErrorMessage } from "./auth-errors";
import { AuthErrorNotice } from "./auth-error-notice";

/**
 * Optional Google sign-in (Issue #35, D-034). Secondary to email + password:
 * the button only starts the OAuth redirect; profile setup (pseudonym, 18+, and
 * consent) still happens on /onboarding, and no Google name or avatar is stored.
 */
export function GoogleAuthButton({ next }: { next?: string | null }) {
  const [isPending, setIsPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleClick() {
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(AUTH_UNAVAILABLE_MESSAGE);
      return;
    }
    setIsPending(true);
    const target = `${window.location.origin}/auth/callback${
      next ? `?next=${encodeURIComponent(next)}` : ""
    }`;
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: target },
    });
    if (oauthError) {
      // On success the browser leaves for Google, so only failures re-enable.
      setError(authErrorMessage(oauthError, "oauth"));
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span aria-hidden className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">atau</span>
        <span aria-hidden className="h-px flex-1 bg-border" />
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={handleClick}
        disabled={isPending}
      >
        <GoogleMark className="size-[18px]" />
        {isPending ? "Mengalihkan ke Google…" : "Lanjutkan dengan Google"}
      </Button>
      {error ? <AuthErrorNotice message={error} /> : null}
    </div>
  );
}
