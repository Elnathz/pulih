import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = {
  title: "Daftar | Pulih",
};

export default function RegisterPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[1.625rem] font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
          Buat akun Pulih
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Username yang kamu pilih tampil di Ruang Cerita. Email hanya dipakai
          untuk masuk dan pemulihan akun.
        </p>
      </div>

      <RegisterForm />

      <div className="border-t border-border/70 pt-3 text-sm">
        <p className="inline-flex min-h-11 items-center gap-1 text-muted-foreground">
          <span>Sudah punya akun?</span>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-sm px-1 font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}