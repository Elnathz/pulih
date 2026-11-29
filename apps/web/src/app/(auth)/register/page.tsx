import Link from "next/link";
import { ModuleShellPage } from "@/components/shell/module-shell-page";

export default function RegisterPage() {
  return (
    <div className="flex flex-col gap-4">
      <ModuleShellPage
        title="Daftar Akun Pulih"
        description="Pendaftaran nama samaran unik, konfirmasi usia 18 tahun ke atas, dan persetujuan privasi."
        wbsRef="WBS 1.9"
        frRef="F00"
      />
      <p className="text-sm">
        Sudah punya akun?{" "}
        <Link href="/login" className="underline underline-offset-4">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
