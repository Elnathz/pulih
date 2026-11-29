"use client";

import { useSearchParams } from "next/navigation";
import { SessionExpiredNotice } from "./session-expired-notice";

/**
 * Reads the `sesi` query flag client-side so `/login` stays static.
 * Must be rendered inside a `<Suspense>` boundary (Cache Components).
 */
export function SessionExpiredSlot() {
  const sesi = useSearchParams().get("sesi");
  if (sesi !== "kedaluwarsa") return null;
  return <SessionExpiredNotice />;
}