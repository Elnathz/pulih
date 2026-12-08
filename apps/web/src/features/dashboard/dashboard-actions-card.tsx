"use client";

import Link from "next/link";
import { ArrowRight, EyeOff, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateId } from "@/lib/format";
import {
  ACTION_SOURCE_LABELS,
  getActionCtaLabel,
  type DashboardAction,
} from "./constants";

interface DashboardActionsCardProps {
  actions: DashboardAction[];
  dismissedCodes: ReadonlySet<string>;
  onDismiss: (code: string) => void;
  onRestoreAll: () => void;
}

/**
 * Ordered daily actions with explicit reason explanations (`PRD FR-10.2`).
 * All items can be dismissed locally without affecting CrisisReferralCard access.
 */
export function DashboardActionsCard({
  actions,
  dismissedCodes,
  onDismiss,
  onRestoreAll,
}: DashboardActionsCardProps) {
  const visibleActions = actions.filter(
    (item) => !(item.dismissible && dismissedCodes.has(item.code)),
  );
  const hiddenCount = actions.length - visibleActions.length;

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">Rekomendasi langkah hari ini</CardTitle>
            <CardDescription>
              Urutan disusun dari kondisi terbarumu; setiap saran dapat
              disembunyikan sementara tanpa penalti.
            </CardDescription>
          </div>
          {hiddenCount > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={onRestoreAll}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Tampilkan {hiddenCount} saran tersembunyi</span>
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {visibleActions.length > 0 ? (
          <ol className="flex flex-col gap-3">
            {visibleActions.map((action) => (
              <li
                key={action.code}
                className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      {ACTION_SOURCE_LABELS[action.source]}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Alasan: {action.reasonLabel}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Diperbarui {formatDateId(action.updatedAt)}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <h3 className="text-base font-semibold text-foreground">
                    {action.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    asChild
                    variant={action.code === "IMMEDIATE_HELP" ? "default" : "outline"}
                    className="min-h-11"
                  >
                    <Link href={action.route}>
                      <span>{getActionCtaLabel(action.code)}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>

                  {action.dismissible ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-h-11 text-muted-foreground"
                      aria-label={`Sembunyikan saran: ${action.title}`}
                      onClick={() => onDismiss(action.code)}
                    >
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                      <span>Abaikan sementara</span>
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="rounded-lg border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
            Semua saran langkah hari ini sedang kamu sembunyikan. Gunakan tombol
            di atas kapan saja jika ingin menampilkannya lagi, atau tetap akses
            kartu rujukan bantuan resmi.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
