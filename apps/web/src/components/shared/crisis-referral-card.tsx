import Link from "next/link";
import { ExternalLink, HeartHandshake, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface CrisisReferralInfo {
  title: string;
  guidance: string;
  helpRoute: string;
  officialChannelLabel: string;
  officialChannelUrl: string;
  emphasized: boolean;
}

interface CrisisReferralCardProps {
  referral: CrisisReferralInfo;
  /** Render inside a live status region when elevated distress triggers urgent emphasis. */
  announce?: boolean;
}

/**
 * Always-available official crisis & non-clinical help referral
 * shared by `/jeda` and `/skrining` (`PRD FR-09.1, FR-11.1`, `D-026`).
 */
export function CrisisReferralCard({
  referral,
  announce = false,
}: CrisisReferralCardProps) {
  const emphasized = referral.emphasized;

  return (
    <Card
      role={announce || emphasized ? "status" : undefined}
      aria-live={emphasized ? "polite" : undefined}
      className={cn(
        emphasized ? "border-destructive bg-card" : "border-border bg-card",
      )}
    >
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={emphasized ? "destructive" : "secondary"}>
            {emphasized ? (
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{emphasized ? "Prioritas dukungan" : "Bantuan resmi"}</span>
          </Badge>
          <span className="text-xs text-muted-foreground">
            Non-klinis · akses lewat kanal bantuan resmi
          </span>
        </div>
        <CardTitle className="text-base">{referral.title}</CardTitle>
        <CardDescription className="text-foreground/85">
          {referral.guidance}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            asChild
            variant={emphasized ? "destructive" : "default"}
            className="h-auto min-h-11 whitespace-normal text-center"
          >
            <Link href={referral.helpRoute}>Buka Rujukan Resmi</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-auto min-h-11 max-w-full whitespace-normal text-left"
          >
            <a
              href={referral.officialChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{referral.officialChannelLabel}</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </Button>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Pulih bukan layanan gawat darurat medis atau terapi. Jika ada risiko
          bahaya langsung, segera hubungi layanan darurat atau IGD terdekat.
        </p>
      </CardContent>
    </Card>
  );
}
