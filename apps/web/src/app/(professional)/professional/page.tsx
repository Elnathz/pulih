import type { Metadata } from "next";

import { ProfessionalWorkspace } from "@/features/consultation/professional-workspace";

export const metadata: Metadata = {
  title: "Workspace Profesional | Pulih",
  description:
    "Pengelolaan slot ketersediaan dan koordinasi janji temu Mode Sandbox.",
  robots: { index: false, follow: false },
};

export default function ProfessionalPage() {
  return <ProfessionalWorkspace />;
}
