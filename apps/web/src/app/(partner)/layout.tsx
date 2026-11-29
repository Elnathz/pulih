import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: "Workspace Mitra | Pulih",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="partner" workspaceTitle="Workspace Mitra">
      {children}
    </AppShell>
  );
}
