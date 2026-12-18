"use client";

import { ErrorPageView } from "@/components/shared/status-page";

export default function PartnerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorPageView context="partner" error={error} reset={reset} />;
}
