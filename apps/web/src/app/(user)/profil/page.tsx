import type { Metadata } from "next";
import { UserProfileWorkspace } from "@/features/auth/user-profile-workspace";

export const metadata: Metadata = { title: "Profil Saya | Pulih", robots: { index: false, follow: false } };

export default function ProfilePage() {
  return <UserProfileWorkspace />;
}
