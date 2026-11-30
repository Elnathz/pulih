"use client";

import * as React from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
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
}

const SIGNED_OUT: SessionState = {
  status: "keluar",
  userId: null,
  accessToken: null,
  profile: null,
};

/**
 * Client session state from Supabase Auth cookies (TDD 3.2).
 *
 * `loading` is true until the first `getUser()` resolves, so guards can avoid
 * flashing the signed-out UI at a signed-in user.
 *
 * When the public env is missing the client is `null` and this returns
 * `keluar` with `loading: false`: the UI shows the signed-out shell rather than
 * hanging on a spinner that can never finish.
 *
 * `profile` stays null here; callers fetch `GET /me` themselves. Keeping this
 * hook network-free means the shell renders without an API round trip.
 */
export function useSession() {
  const [state, setState] = React.useState<SessionState>(SIGNED_OUT);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (!data.user) {
        setState(SIGNED_OUT);
        setLoading(false);
        return;
      }
      void supabase.auth.getSession().then(({ data: session }) => {
        if (!active) return;
        setState({
          status: "masuk",
          userId: data.user.id,
          accessToken: session.session?.access_token ?? null,
          profile: null,
        });
        setLoading(false);
      });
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
        });
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return { ...state, loading } as const;
}