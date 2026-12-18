import type { Metadata } from "next";
import { RoleSettings } from "@/features/auth/role-settings";

export const metadata: Metadata = { title: "Pengaturan Profesional | Pulih" };

export default function ProfessionalSettingsPage() {
  return <RoleSettings role="professional" />;
}
