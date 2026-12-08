import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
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
    <div className="flex min-h-screen flex-col bg-muted/30">
      {/* Same brand lockup as PublicHeader, but without the nav and the
          "Masuk" button, which make no sense on a sign-in screen and would
          turn this group into a client component. */}
      <header className="border-b border-border bg-background">
        {/* Full-bleed like PublicHeader: the brand sits on the left edge and the
            Jeda CTA on the right edge. Only the form card stays narrow. */}
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:h-20 sm:px-8">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <PulihMark className="size-8" />
            <span className="text-xl font-semibold tracking-tight text-primary sm:text-2xl">
              Pulih
            </span>
          </Link>
          <HelpCta
            label="Butuh Jeda"
            className="min-h-11 rounded-full px-4 text-xs sm:px-5 sm:text-sm"
          />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-4 py-8 sm:py-12">
        <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}