import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ExpiredLinkSlot } from "@/features/auth/expired-link-slot";
import { ResendVerificationSlot } from "@/features/auth/resend-verification-slot";

export const metadata: Metadata = {
  title: "Verifikasi email | Pulih",
};

export default function VerifikasiEmailPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Periksa email kamu
        </h1>
        <p className="text-sm text-muted-foreground">
          Kami mengirim tautan verifikasi. Buka tautan itu agar akun bisa
          dipakai masuk.
        </p>
      </div>

      <Suspense fallback={null}>
        <ExpiredLinkSlot
          title="Tautan verifikasi tidak berlaku"
          message="Tautan verifikasi sudah kedaluwarsa atau pernah dipakai. Kalau akunmu sudah sempat terkonfirmasi, coba langsung masuk; kalau belum, kirim ulang tautan baru di bawah."
          incompleteTitle="Tautan verifikasi belum lengkap"
          incompleteMessage="Tautan verifikasi yang kamu buka tidak memuat data yang diperlukan. Kirim ulang tautan baru di bawah, lalu buka dari email."
        />
      </Suspense>

      <Alert variant="muted">
        <AlertTitle>Belum menerima email?</AlertTitle>
        <AlertDescription>
          Tunggu satu menit, lalu periksa folder spam. Jika masih belum masuk,
          masukkan kembali emailmu di bawah untuk mengirim ulang tautan.
        </AlertDescription>
      </Alert>

      <ResendVerificationSlot />

      <div className="flex flex-col gap-2 text-sm">
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Kembali ke masuk</Link>
        </Button>
        <Link
          href="/jeda"
          className="w-fit rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Buka Jeda tanpa login
        </Link>
      </div>
    </div>
  );
}
