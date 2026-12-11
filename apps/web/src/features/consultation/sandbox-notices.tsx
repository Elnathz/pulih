import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  NON_CLINICAL_FALLBACK_NOTICE,
  SANDBOX_FALLBACK_NOTICE,
} from "./constants";

/**
 * Official referral hierarchy block placed at the top of `/konsultasi` above
 * the sandbox directory (`AGENTS 9`, `D-024`, Issue #107).
 */
export function OfficialReferralBanner() {
  return (
    <section
      className="flex flex-col gap-3 rounded-lg border border-border bg-secondary/55 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      aria-labelledby="rujukan-resmi-title"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h2
          id="rujukan-resmi-title"
          className="text-sm font-semibold text-foreground"
        >
          Butuh bantuan profesional nyata sekarang?
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Hubungi layanan resmi gratis{" "}
          <span className="font-semibold text-foreground">Healing119</span> (119
          ekstensi 8) atau buka daftar kanal bantuan terverifikasi.
        </p>
      </div>
      <Button asChild size="sm" className="min-h-11 shrink-0">
        <Link href="/bantuan">Buka Bantuan Resmi (Healing119)</Link>
      </Button>
    </section>
  );
}

/**
 * Compact Mode Sandbox & non-clinical boundary notice (`D-038`, Issue #107).
 * Preserves the API's `sandboxNotice` and `nonClinicalNotice` verbatim.
 */
export function SandboxModeBanner({
  sandboxNotice,
  nonClinicalNotice,
}: {
  sandboxNotice?: string | null;
  nonClinicalNotice?: string | null;
}) {
  return (
    <div
      className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/45 px-4 py-3 text-xs"
      role="status"
    >
      <div className="flex flex-wrap items-center gap-2">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <Badge variant="secondary">Mode Sandbox</Badge>
        <span className="text-foreground">
          {sandboxNotice || SANDBOX_FALLBACK_NOTICE}
        </span>
      </div>
      <p className="text-muted-foreground">
        {nonClinicalNotice || NON_CLINICAL_FALLBACK_NOTICE}
      </p>
    </div>
  );
}
