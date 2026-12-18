import type { Metadata } from "next";
import { RoleSettings } from "@/features/auth/role-settings";

export const metadata: Metadata = { title: "Pengaturan Mitra | Pulih" };

export default function PartnerSettingsPage() {
  return <RoleSettings role="partner" />;
}
