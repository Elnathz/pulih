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
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Masuk ke Pulih
        </h1>
        <p className="text-sm text-muted-foreground">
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
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <p>
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Daftar
          </Link>
        </p>
        <Link
          href="/lupa-password"
          className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Lupa kata sandi?
        </Link>
      </div>
    </div>
  );
}