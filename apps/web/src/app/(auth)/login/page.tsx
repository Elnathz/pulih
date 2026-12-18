import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/login-form";
import { OAuthNoticeSlot } from "@/features/auth/oauth-notice-slot";
import { SessionExpiredSlot } from "@/features/auth/session-expired-slot";

export const metadata: Metadata = {
  title: "Masuk | Pulih",
};

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
          Masuk ke Pulih
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Akun dipakai untuk menyimpan check-in dan rencana keuanganmu. Kamu
          bisa memakai Jeda tanpa masuk.
        </p>
      </div>

      <Suspense fallback={null}>
        <SessionExpiredSlot />
      </Suspense>

      <Suspense fallback={null}>
        <OAuthNoticeSlot />
      </Suspense>

      {/* LoginForm reads `?lanjut=` via useSearchParams, so it needs a boundary. */}
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>

      {/* "Buka Jeda" lives in the header, so the footer keeps only the two
          links that move the person forward. */}
      <div className="flex flex-col gap-1 border-t border-border/70 pt-3 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4">
        <p className="inline-flex min-h-11 items-center gap-1 text-muted-foreground">
          <span>Belum punya akun?</span>
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center rounded-sm px-1 font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Daftar
          </Link>
        </p>
        <Link
          href="/lupa-password"
          className="inline-flex min-h-11 w-fit items-center rounded-sm px-1 font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Lupa kata sandi?
        </Link>
      </div>
    </div>
  );
}