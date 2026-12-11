"use client";

import Link from "next/link";
import { ArrowRight, EyeOff, RotateCcw } from "lucide-react";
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
      <CardHeader className="gap-2 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="text-lg">Rekomendasi langkah hari ini</CardTitle>
            <CardDescription className="text-xs leading-relaxed">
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

      <CardContent className="p-0">
        {visibleActions.length > 0 ? (
          <ol className="divide-y divide-border border-t border-border">
            {visibleActions.map((action, index) => (
              <li
                key={action.code}
                className="flex flex-col gap-3 px-5 py-4 transition-[background-color] duration-150 hover:bg-muted/30"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-primary">
                      {index + 1}. {ACTION_SOURCE_LABELS[action.source]}
                    </span>
                    <span className="text-muted-foreground">
                      ({action.reasonLabel})
                    </span>
                  </div>
                  <span>Diperbarui {formatDateId(action.updatedAt)}</span>
                </div>

                <div className="flex flex-col gap-1">
                  <h3 className="text-base font-semibold text-foreground">
                    {action.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Button
                    asChild
                    variant={action.code === "IMMEDIATE_HELP" ? "default" : "outline"}
                    className="group min-h-11"
                  >
                    <Link href={action.route}>
                      <span>{getActionCtaLabel(action.code)}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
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
          <div className="border-t border-border px-5 py-6 text-sm leading-relaxed text-muted-foreground">
            Semua saran langkah hari ini sedang kamu sembunyikan. Gunakan tombol
            di atas kapan saja jika ingin menampilkannya lagi, atau tetap akses
            kartu rujukan bantuan resmi.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
