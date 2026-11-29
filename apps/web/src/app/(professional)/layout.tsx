import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";

export const metadata: Metadata = {
  title: "Workspace Profesional | Pulih",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ProfessionalLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AppShell role="professional" workspaceTitle="Workspace Profesional">
      {children}
    </AppShell>
  );
}
