"use client";

import * as React from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { readSupabaseEnv } from "@/lib/supabase/env";
import type { UserProfile } from "@pulih/contracts";

export type SessionStatus = "memuat" | "masuk" | "keluar";

export interface SessionState {
  status: SessionStatus;
  /** Supabase auth user id; null while loading or signed out. */
  userId: string | null;
  /** JWT to send as `Authorization: Bearer` to the API (TDD 3.2). */
  accessToken: string | null;
  /** Backend profile from `GET /me`; null until fetched or when absent. */
  profile: UserProfile | null;
  /**
   * Pseudonym typed at `/register`, carried in `user_metadata.username` so it
   * survives the email-confirmation round trip on any tab or device. Only a
   * prefill hint: the backend profile stays the source of truth.
   */
  username: string | null;
}

const SIGNED_OUT: SessionState = {
  status: "keluar",
  userId: null,
  accessToken: null,
  profile: null,
  username: null,
};

const PENDING: SessionState = {
  status: "memuat",
  userId: null,
  accessToken: null,
  profile: null,
  username: null,
};

/** Reads the sign-up pseudonym hint without trusting it as profile data. */
function metadataUsername(user: { user_metadata?: Record<string, unknown> }): string | null {
  const value = user.user_metadata?.username;
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

/**
 * Client session state from Supabase Auth cookies (TDD 3.2).
 *
 * Starts as `memuat` only when the public env exists; without it the answer is
 * already known to be `keluar`, so no effect has to correct it — the UI shows
 * the signed-out shell instead of a spinner that can never finish.
 *
 * `profile` stays null here; callers fetch `GET /me` themselves. Keeping this
 * hook network-free means the shell renders without an API round trip.
 */
export function useSession() {
  const [state, setState] = React.useState<SessionState>(() =>
    readSupabaseEnv() ? PENDING : SIGNED_OUT,
  );

  React.useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;

    void supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        if (!data.user) {
          setState(SIGNED_OUT);
          return;
        }
        void supabase.auth
          .getSession()
          .then(({ data: session }) => {
            if (!active) return;
            setState({
              status: "masuk",
              userId: data.user.id,
              accessToken: session.session?.access_token ?? null,
              profile: null,
              username: metadataUsername(data.user),
            });
          })
          // A failed session read must not pin the shell on "memuat" forever;
          // fall back to signed-out so the sign-in path stays reachable.
          .catch(() => {
            if (active) setState(SIGNED_OUT);
          });
      })
      .catch(() => {
        if (active) setState(SIGNED_OUT);
      });

    // Fires on sign-in, sign-out, and token refresh. `SIGNED_OUT` must reset
    // the state so a stale pseudonym never survives a logout.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session?.user) {
        setState(SIGNED_OUT);
      } else {
        setState({
          status: "masuk",
          userId: session.user.id,
          accessToken: session.access_token,
          profile: null,
          username: metadataUsername(session.user),
        });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return { ...state, loading: state.status === "memuat" } as const;
}