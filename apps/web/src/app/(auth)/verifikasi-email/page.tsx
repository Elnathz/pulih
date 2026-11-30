import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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

      <Alert variant="muted">
        <AlertTitle>Belum menerima email?</AlertTitle>
        <AlertDescription>
          Tunggu satu menit, lalu periksa folder spam. Jika tetap belum masuk,
          kirim ulang tautan verifikasi atau periksa kembali alamat emailmu.
        </AlertDescription>
      </Alert>

      <Suspense fallback={null}>
        <ResendVerificationSlot />
      </Suspense>

      <div className="flex flex-col gap-2 text-sm">
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Kembali ke masuk</Link>
        </Button>
        <Link href="/jeda" className="w-fit underline underline-offset-4">
          Buka Jeda tanpa login
        </Link>
      </div>
    </div>
  );
}
