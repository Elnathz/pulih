import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: "Ruang Pemulihan | Pulih",
  robots: {
    index: false,
    follow: false,
  },
};

export default function UserLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="user" workspaceTitle="Ruang Pemulihan">
      {children}
    </AppShell>
  );
}
