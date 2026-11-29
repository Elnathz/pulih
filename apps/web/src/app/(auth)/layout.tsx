import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { HelpCta } from "@/components/shared/help-cta";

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
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight"
          >
            Pulih
          </Link>
          <HelpCta label="Butuh Jeda" />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        {children}
      </main>
    </div>
  );
}
