"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { clearPrivateQueryCache } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface SessionControlsProps {
  /** Signed-in user pseudonym from `GET /me`; null means unavailable or signed out. */
  pseudonym: string | null;
  /** True when a Supabase browser session exists even if `GET /me` has not resolved. */
  signedIn?: boolean;
  /** True while the initial Supabase session check is still running. */
  loading?: boolean;
  /** Collapses to icon-free compact rows inside the mobile drawer. */
  compact?: boolean;
  /** Hides the pseudonym label when rendered separately in the sidebar header card. */
  hideIdentity?: boolean;
}

/**
 * Sign-in / sign-out controls for the app shell (PRD FR-00.1).
 *
 * Sign out clears the session cookie and every user-scoped query so a second
 * person on the same device cannot read the previous cache (TDD 3.2, AGENTS 8.1).
 */
export function SessionControls({
  pseudonym,
  signedIn = Boolean(pseudonym),
  loading = false,
  compact,
  hideIdentity = false,
}: SessionControlsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (loading && !signedIn && !pseudonym) {
    return (
      <p className="text-xs text-muted-foreground">Memeriksa sesi…</p>
    );
  }

  if (!signedIn && !pseudonym) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs text-muted-foreground">
          Belum ada sesi aktif.
        </p>
        <div className={compact ? "flex flex-col gap-2" : "flex flex-wrap gap-2"}>
          <Button asChild size="sm" className="w-full">
            <Link href="/login">Masuk</Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="w-full">
            <Link href="/register">Daftar</Link>
          </Button>
        </div>
      </div>
    );
  }

  async function signOut() {
    setError(null);
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowserClient();
      // A missing client still clears the cache: never leave data behind
      // because the env happens to be unset.
      if (supabase) await supabase.auth.signOut();
      clearPrivateQueryCache(queryClient);
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Gagal keluar. Coba lagi.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {!hideIdentity ? (
        <p className="truncate text-sm font-medium text-foreground">
          {pseudonym ?? "Sesi aktif"}
        </p>
      ) : null}
      <Button
        variant="outline"
        size={hideIdentity ? "sm" : "default"}
        className="w-full"
        disabled={signingOut}
        onClick={() => void signOut()}
      >
        {signingOut ? "Keluar…" : "Keluar"}
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}