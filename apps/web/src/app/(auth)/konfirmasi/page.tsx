import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmEmailForm } from "@/features/auth/confirm-email-form";

export const metadata: Metadata = {
  title: "Konfirmasi email | Pulih",
};

export default function KonfirmasiEmailPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Satu langkah lagi
        </h1>
        <p className="text-sm text-muted-foreground">
          Tekan tombol di bawah untuk menyelesaikan verifikasi akun dan masuk ke
          Pulih.
        </p>
      </div>

      <Suspense fallback={null}>
        <ConfirmEmailForm />
      </Suspense>
    </div>
  );
}
