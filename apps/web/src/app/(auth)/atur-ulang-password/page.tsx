import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExpiredLinkSlot } from "@/features/auth/expired-link-slot";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Atur ulang kata sandi | Pulih",
};

export default function AturUlangPasswordPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Buat kata sandi baru
        </h1>
        <p className="text-sm text-muted-foreground">
          Pilih kata sandi yang belum pernah kamu pakai di layanan lain.
        </p>
      </div>

      <Suspense fallback={null}>
        <ExpiredLinkSlot
          title="Tautan atur ulang tidak berlaku"
          message="Tautan atur ulang sudah tidak berlaku. Minta tautan baru dari halaman lupa kata sandi."
          incompleteTitle="Tautan atur ulang belum lengkap"
          incompleteMessage="Tautan atur ulang yang kamu buka tidak memuat data yang diperlukan. Minta tautan baru dari halaman lupa kata sandi."
        />
      </Suspense>

      <ResetPasswordForm />

      <p className="text-sm">
        Tautan sudah kedaluwarsa?{" "}
        <Link
          href="/lupa-password"
          className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Minta tautan baru
        </Link>
      </p>
    </div>
  );
}