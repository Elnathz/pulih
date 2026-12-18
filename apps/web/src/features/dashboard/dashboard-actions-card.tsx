"use client";

import Link from "next/link";
import {
  Bell,
  Briefcase,
  CalendarCheck2,
  ChevronRight,
  EyeOff,
  HeartHandshake,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  getActionCtaLabel,
  type DashboardAction,
} from "./constants";

interface DashboardActionsCardProps {
  actions: DashboardAction[];
  dismissedCodes: ReadonlySet<string>;
  onDismiss: (code: string) => void;
  onRestoreAll: () => void;
  footerSlot?: React.ReactNode;
  className?: string;
}

function getActionBadgeVisual(action: DashboardAction) {
  if (action.code === "IMMEDIATE_HELP" || action.source === "SYSTEM_SUPPORT") {
    return {
      icon: HeartHandshake,
      className: "bg-warm-cta text-warm-cta-foreground",
    };
  }
  if (action.source === "RECOVERY_CHECKINS") {
    return {
      icon: CalendarCheck2,
      className: "bg-primary text-primary-foreground",
    };
  }
  if (action.source === "FINANCE") {
    return {
      icon: Wallet,
      className: "bg-secondary text-primary",
    };
  }
  return {
    icon: Briefcase,
    className: "bg-secondary text-primary",
  };
}

export function DashboardActionsCard({
  actions,
  dismissedCodes,
  onDismiss,
  onRestoreAll,
  footerSlot,
  className,
}: DashboardActionsCardProps) {
  const visibleActions = actions.filter(
    (item) => !(item.dismissible && dismissedCodes.has(item.code)),
  );
  const hiddenCount = actions.length - visibleActions.length;

  return (
    <section
      aria-labelledby="langkah-hari-ini"
      className={cn("flex h-full flex-col gap-3", className)}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 px-0.5">
        <div className="inline-flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
          <h2
            id="langkah-hari-ini"
            className="text-sm font-semibold tracking-tight text-foreground"
          >
            Langkah hari ini
          </h2>
        </div>

        {hiddenCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-8 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-secondary/60"
            onClick={onRestoreAll}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tampilkan {hiddenCount} saran tersembunyi</span>
          </Button>
        ) : null}
      </div>

      {visibleActions.length > 0 ? (
        <ol className="flex flex-1 flex-col gap-3">
          {visibleActions.map((action, index) => {
            const visual = getActionBadgeVisual(action);
            const Icon = visual.icon;
            return (
              <li
                key={action.code}
                style={{ "--dash-delay": `${90 + index * 55}ms` } as React.CSSProperties}
                className="dash-card-enter group flex flex-1 items-center gap-3 rounded-2xl border border-border/65 bg-card px-3.5 py-3 shadow-[0_14px_32px_-12px_rgba(24,71,53,0.16),0_4px_12px_-3px_rgba(24,71,53,0.07)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_20px_40px_-14px_rgba(24,71,53,0.22),0_6px_14px_-4px_rgba(24,71,53,0.1)]"
              >
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
                    visual.className,
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    href={action.route}
                    className="rounded-sm text-sm font-semibold leading-snug text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {action.title}
                  </Link>
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                  <Link
                    href={action.route}
                    className="inline-flex w-fit items-center gap-0.5 text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>{getActionCtaLabel(action.code)}</span>
                    <ChevronRight
                      className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                {action.dismissible ? (
                  <button
                    type="button"
                    aria-label={`Sembunyikan saran: ${action.title}`}
                    title="Abaikan sementara"
                    onClick={() => onDismiss(action.code)}
                    className="flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="flex flex-1 items-center rounded-2xl border border-dashed border-border bg-card/75 p-4 text-xs leading-relaxed text-muted-foreground shadow-[0_8px_20px_-10px_rgba(24,71,53,0.1)]">
          Semua saran langkah hari ini sedang kamu sembunyikan. Gunakan tombol
          di atas kapan saja jika ingin menampilkannya lagi, atau tetap akses
          kartu rujukan bantuan resmi.
        </div>
      )}

      {footerSlot}
    </section>
  );
}
