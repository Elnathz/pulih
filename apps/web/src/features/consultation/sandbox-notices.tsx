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
      className="flex flex-col gap-3 rounded-xl border border-border bg-secondary p-4 sm:p-5"
      aria-labelledby="rujukan-resmi-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="rujukan-resmi-title"
          className="text-base font-semibold text-foreground"
        >
          Butuh bantuan profesional nyata sekarang?
        </h2>
        <Badge variant="outline">Jalur utama</Badge>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Pulih bukan layanan medis dan tidak menyediakan diagnosis klinis. Untuk
        dukungan psikologis resmi dan gratis, hubungi layanan pemerintah{" "}
        <span className="font-semibold text-foreground">Healing119</span> (119
        ekstensi 8) atau buka daftar kanal bantuan terverifikasi.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild className="min-h-11">
          <Link href="/bantuan">Buka Bantuan Resmi (Healing119)</Link>
        </Button>
      </div>
    </section>
  );
}

/**
 * Page-level Mode Sandbox & non-clinical boundary banner (`D-038`, Issue #107).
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
      className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4"
      role="status"
    >
      <div className="flex flex-wrap items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
        <Badge variant="secondary">Mode Sandbox</Badge>
        <span className="text-xs text-muted-foreground">
          Simulasi teknis · bukan layanan klinis
        </span>
      </div>
      <p className="text-sm text-foreground">
        {sandboxNotice || SANDBOX_FALLBACK_NOTICE}
      </p>
      <p className="text-xs text-muted-foreground">
        {nonClinicalNotice || NON_CLINICAL_FALLBACK_NOTICE}
      </p>
    </div>
  );
}
