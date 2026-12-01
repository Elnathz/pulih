import type { Metadata } from "next";
import { SettingsTabs } from "@/features/auth/settings-tabs";

export const metadata: Metadata = {
  title: "Pengaturan akun | Pulih",
};

export default function PengaturanPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Pengaturan akun dan privasi
        </h1>
        <p className="text-sm text-muted-foreground">
          Nama samaran, zona waktu, persetujuan, dan kendali data milikmu.
        </p>
      </div>

      <SettingsTabs />
    </div>
  );
}