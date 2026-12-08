import type { Metadata } from "next";
import Link from "next/link";
import { PasswordResetForm } from "@/features/auth/password-reset-form";

export const metadata: Metadata = {
  title: "Lupa kata sandi | Pulih",
};

export default function LupaPasswordPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Atur ulang kata sandi
        </h1>
        <p className="text-sm text-muted-foreground">
          Masukkan email akun. Kami kirim tautan untuk membuat kata sandi baru.
        </p>
      </div>

      <PasswordResetForm />

      <p className="text-sm">
        Ingat kata sandi?{" "}
        <Link
          href="/login"
          className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Kembali ke masuk
        </Link>
      </p>
    </div>
  );
}