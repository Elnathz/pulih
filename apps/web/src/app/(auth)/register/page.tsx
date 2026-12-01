import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = {
  title: "Daftar | Pulih",
};

export default function RegisterPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Buat akun Pulih</h1>
        <p className="text-sm text-muted-foreground">
          Nama samaran yang kamu pilih tampil di Ruang Cerita. Email hanya
          dipakai untuk masuk dan pemulihan akun.
        </p>
      </div>

      <RegisterForm />

      <p className="text-sm">
        Sudah punya akun?{" "}
        <Link href="/login" className="underline underline-offset-4">
          Masuk
        </Link>
      </p>
    </div>
  );
}