import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: "Moderasi dan Admin | Pulih",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell role="admin" workspaceTitle="Moderasi dan Admin">
      {children}
    </AppShell>
  );
}
