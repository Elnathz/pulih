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

      <div className="flex flex-col gap-2 text-sm">
        <Link
          href="/lupa-password"
          className="w-fit underline underline-offset-4"
        >
          Lupa kata sandi?
        </Link>
        <p>
          Belum punya akun?{" "}
          <Link href="/register" className="underline underline-offset-4">
            Daftar
          </Link>
        </p>
        <p className="text-muted-foreground">
          Butuh bantuan sekarang?{" "}
          <Link href="/jeda" className="underline underline-offset-4">
            Buka Jeda tanpa login
          </Link>
        </p>
      </div>
    </div>
  );
}