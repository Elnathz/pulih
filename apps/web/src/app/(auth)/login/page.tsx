import Link from "next/link";
import { ModuleShellPage } from "@/components/shell/module-shell-page";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-4">
      <ModuleShellPage
        title="Masuk ke Pulih"
        description="Autentikasi melalui Supabase Auth disiapkan setelah WBS 1.8 (backend JWT) dan desain auth WBS 2.11.2."
        wbsRef="WBS 1.9"
        frRef="F00"
      />
      <div className="flex items-center justify-between text-sm">
        <Link href="/register" className="underline underline-offset-4">
          Belum punya akun? Daftar
        </Link>
        <Button asChild variant="ghost" size="sm">
          <Link href="/jeda">Akses Jeda tanpa login</Link>
        </Button>
      </div>
    </div>
  );
}
