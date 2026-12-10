"use client";

import { ErrorPageView } from "@/components/shared/status-page";

export default function ProfessionalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorPageView context="professional" error={error} reset={reset} />;
}
