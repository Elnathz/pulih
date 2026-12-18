import type { Metadata } from "next";
import { RoleSettings } from "@/features/auth/role-settings";

export const metadata: Metadata = { title: "Pengaturan Admin | Pulih" };

export default function AdminSettingsPage() {
  return <RoleSettings role="admin" />;
}
