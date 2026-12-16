import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { SettingsTabs } from "@/features/auth/settings-tabs";

export const metadata: Metadata = {
  title: "Pengaturan akun | Pulih",
};

export default function PengaturanPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pengaturan akun dan privasi"
        description="Username, zona waktu, persetujuan, dan kendali data milikmu."
      />

      <SettingsTabs />
    </div>
  );
}
