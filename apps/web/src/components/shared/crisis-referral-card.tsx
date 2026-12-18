import Link from "next/link";
import { ExternalLink, HeartHandshake, ShieldAlert } from "lucide-react";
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
  /** Compact variant for dense side columns such as the Dashboard right rail. */
  compact?: boolean;
  className?: string;
}

export function CrisisReferralCard({
  referral,
  announce = false,
  compact = false,
  className,
}: CrisisReferralCardProps) {
  const emphasized = referral.emphasized;

  if (compact) {
    return (
      <div
        role={announce || emphasized ? "status" : undefined}
        aria-live={emphasized ? "polite" : undefined}
        className={cn(
          "flex flex-col gap-2.5 rounded-2xl border bg-card px-3.5 py-3 shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-14px_rgba(24,71,53,0.22),0_6px_14px_-4px_rgba(24,71,53,0.1)]",
          emphasized ? "border-destructive/60" : "border-border/65 hover:border-primary/35",
          className,
        )}
      >
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              emphasized
                ? "bg-destructive text-destructive-foreground"
                : "bg-secondary text-primary",
            )}
          >
            {emphasized ? (
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            ) : (
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate text-sm font-semibold leading-snug text-foreground">
              {referral.title}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              Pulih bukan layanan gawat darurat medis atau terapi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            asChild
            size="sm"
            variant={emphasized ? "destructive" : "default"}
            className="min-h-9 shrink-0 rounded-xl px-3 text-xs font-semibold"
          >
            <Link href={referral.helpRoute}>
              Buka Rujukan Resmi
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="min-h-9 min-w-0 flex-1 rounded-xl px-2.5 text-xs"
          >
            <a
              href={referral.officialChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={referral.officialChannelLabel}
              className="inline-flex min-w-0 items-center justify-center gap-1"
            >
              <span className="truncate">{referral.officialChannelLabel}</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card
      role={announce || emphasized ? "status" : undefined}
      aria-live={emphasized ? "polite" : undefined}
      className={cn(
        "flex flex-col justify-between rounded-2xl",
        emphasized
          ? "border-destructive/60 bg-card"
          : "border-border/80 bg-card",
        className,
      )}
    >
      <CardHeader className="gap-2 pb-3">
        <div
          className={cn(
            "inline-flex items-center gap-1.5 text-xs font-semibold",
            emphasized ? "text-destructive" : "text-warm-cta",
          )}
        >
          {emphasized ? (
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{emphasized ? "Prioritas dukungan" : "Bantuan resmi"}</span>
        </div>
        <CardTitle className="text-base font-semibold leading-snug">
          {referral.title}
        </CardTitle>
        <CardDescription className="text-xs leading-relaxed text-muted-foreground">
          {referral.guidance}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            asChild
            size="sm"
            variant={emphasized ? "destructive" : "default"}
            className="h-auto min-h-11 rounded-xl px-4 whitespace-normal text-center"
          >
            <Link href={referral.helpRoute}>Buka Rujukan Resmi</Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-auto min-h-11 max-w-full rounded-xl px-4 whitespace-normal text-left"
          >
            <a
              href={referral.officialChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{referral.officialChannelLabel}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </Button>
        </div>
        <p className="border-t border-border/70 pt-3 text-[11px] leading-relaxed text-muted-foreground">
          Pulih bukan layanan gawat darurat medis atau terapi. Jika ada risiko
          bahaya langsung, segera hubungi layanan darurat atau IGD terdekat.
        </p>
      </CardContent>
    </Card>
  );
}
