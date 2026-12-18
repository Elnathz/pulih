import type { ReactNode } from "react";
import { PartnerWorkspaceFrame } from "@/features/karya/partner/partner-workspace";

export default function PartnerWorkspaceLayout({ children }: { children: ReactNode }) {
  return <PartnerWorkspaceFrame>{children}</PartnerWorkspaceFrame>;
}
