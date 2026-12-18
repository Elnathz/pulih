import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HelpCta } from "@/components/shared/help-cta";
import { PulihMark } from "@/components/shared/pulih-mark";

export const metadata: Metadata = {
  title: "Masuk atau Daftar | Pulih",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] bg-gradient-to-b from-accent/40 via-background to-background"
      />
      {/* Same brand lockup as PublicHeader, but without the nav and the
          "Masuk" button, which make no sense on a sign-in screen and would
          turn this group into a client component. */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/95 backdrop-blur-xs">
        {/* Full-bleed like PublicHeader: the brand sits on the left edge and the
            Jeda CTA on the right edge. Only the form card stays narrow. */}
        <div className="mx-auto flex h-14 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:h-20 sm:px-8">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:gap-2.5"
          >
            <PulihMark className="size-7 sm:size-8" />
            <span className="text-lg font-semibold tracking-tight text-primary sm:text-2xl">
              Pulih
            </span>
          </Link>
          <HelpCta
            label="Butuh Jeda"
            className="min-h-11 rounded-full px-3.5 text-xs sm:px-5 sm:text-sm"
          />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[496px] flex-1 flex-col justify-center px-4 py-5 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:py-12">
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-[var(--card-elevated-shadow)] sm:p-8">
          {children}
        </div>
        <div className="mt-4 flex justify-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </main>
    </div>
  );
}