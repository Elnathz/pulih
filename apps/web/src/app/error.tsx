"use client";

import { ErrorPageView } from "@/components/shared/status-page";
import { PublicFooter } from "@/components/shell/public-footer";
import { PublicHeader } from "@/components/shell/public-header";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main
        id="konten"
        tabIndex={-1}
        className="flex flex-1 items-center focus:outline-none"
      >
        <ErrorPageView context="public" error={error} reset={reset} />
      </main>
      <PublicFooter />
    </div>
  );
}
