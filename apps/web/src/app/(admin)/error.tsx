"use client";

import { ErrorPageView } from "@/components/shared/status-page";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorPageView context="admin" error={error} reset={reset} />;
}
