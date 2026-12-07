"use client";

import { useSearchParams } from "next/navigation";
import { OAuthFailureNotice } from "./oauth-failure-notice";

/**
 * Reads the `masuk` query flag set by /auth/callback when a Google hop failed
 * or was cancelled. Client-side so /login stays static; render inside a
 * `<Suspense>` boundary (Cache Components).
 */
export function OAuthNoticeSlot() {
  const masuk = useSearchParams().get("masuk");
  if (masuk !== "batal" && masuk !== "gagal") return null;
  return <OAuthFailureNotice reason={masuk} />;
}
