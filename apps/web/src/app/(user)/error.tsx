"use client";

import { ErrorPageView } from "@/components/shared/status-page";

export default function UserError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorPageView context="user" error={error} reset={reset} />;
}
