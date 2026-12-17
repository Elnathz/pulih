import type { Metadata } from "next";
import Link from "next/link";
import { PasswordResetForm } from "@/features/auth/password-reset-form";

export const metadata: Metadata = {
  title: "Lupa kata sandi | Pulih",
};

export default function LupaPasswordPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
          Atur ulang kata sandi
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Masukkan email akun. Kami kirim tautan untuk membuat kata sandi baru.
        </p>
      </div>

      <PasswordResetForm />

      <div className="border-t border-border/70 pt-3 text-sm">
        <p className="inline-flex min-h-11 items-center gap-1 text-muted-foreground">
          <span>Ingat kata sandi?</span>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-sm px-1 font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Kembali ke masuk
          </Link>
        </p>
      </div>
    </div>
  );
}