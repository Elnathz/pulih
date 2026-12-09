"use client";

import { Check, Users } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { communityErrorMessage } from "./community-api";
import type { CommunityCircle } from "./constants";

interface CircleDirectoryProps {
  circles: CommunityCircle[] | undefined;
  isLoading: boolean;
  error: unknown;
  busyCircleId: string | null;
  selectedCircleId: string | null;
  onRetry: () => void;
  onSelect: (circle: CommunityCircle) => void;
  onSetMembership: (circle: CommunityCircle, joined: boolean) => void;
}

/**
 * Recovery Circle directory (`D-037`, PRD FR-07.1). Each circle is a moderated
 * text thread, not a realtime room: joining only unlocks posting inside it.
 */
export function CircleDirectory({
  circles,
  isLoading,
  error,
  busyCircleId,
  selectedCircleId,
  onRetry,
  onSelect,
  onSetMembership,
}: CircleDirectoryProps) {
  if (isLoading) {
    return <LoadingState label="Memuat lingkaran..." rows={2} />;
  }

  if (error) {
    return (
      <ErrorState
        title="Lingkaran gagal dimuat"
        description={communityErrorMessage(error)}
        onRetry={onRetry}
      />
    );
  }

  if (!circles || circles.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        Belum ada lingkaran yang dibuka moderator.
      </p>
    );
  }

  return (
    <ul className="grid list-none grid-cols-1 gap-4 md:grid-cols-2">
      {circles.map((circle) => {
        const busy = busyCircleId === circle.id;
        const selected = selectedCircleId === circle.id;
        return (
          <li key={circle.id} className="min-w-0">
            <article className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  {circle.title}
                </h3>
                {circle.joined ? (
                  <Badge variant="secondary" className="gap-1">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Diikuti
                  </Badge>
                ) : null}
                <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {circle.memberCount} anggota
                </span>
              </div>

              <p className="text-sm text-muted-foreground">
                {circle.description}
              </p>

              <details className="rounded-md border border-border bg-muted px-3 py-2">
                <summary className="cursor-pointer text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  Aturan lingkaran
                </summary>
                <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                  {circle.rules}
                </p>
              </details>

              <div className="mt-auto flex flex-wrap gap-2">
                <Button
                  type="button"
                  className="min-h-11"
                  aria-pressed={selected}
                  disabled={selected}
                  onClick={() => onSelect(circle)}
                >
                  {selected ? "Sedang dibuka" : "Buka thread"}
                </Button>
                {circle.joined ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => onSetMembership(circle, false)}
                  >
                    {busy ? "Memproses..." : "Keluar"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={busy}
                    onClick={() => onSetMembership(circle, true)}
                  >
                    {busy ? "Memproses..." : "Gabung lingkaran"}
                  </Button>
                )}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
