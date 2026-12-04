"use client";

import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { communityErrorMessage } from "./community-api";
import {
  formatRelativeId,
  type CommunityBlock,
} from "./constants";

interface BlockListPanelProps {
  blocks: CommunityBlock[] | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onUnblock: (blockedUserId: string) => void;
  busyId?: string | null;
}

/**
 * Two-way blocks hide each side from the other's feed (TDD 4.4). Unblocking is
 * the only action here; blocking happens from a post or comment.
 */
export function BlockListPanel({
  blocks,
  isLoading,
  error,
  onRetry,
  onUnblock,
  busyId,
}: BlockListPanelProps) {
  if (isLoading) {
    return <LoadingState label="Memuat daftar blokir..." rows={2} />;
  }

  if (error) {
    return (
      <ErrorState
        title="Daftar blokir gagal dimuat"
        description={communityErrorMessage(error)}
        onRetry={onRetry}
      />
    );
  }

  if (!blocks || blocks.length === 0) {
    return (
      <EmptyState
        icon={<UserX className="h-5 w-5" aria-hidden="true" />}
        title="Belum ada yang diblokir"
        description="Kalau kamu memblokir seseorang, kiriman dan komentarnya tidak akan muncul lagi untukmu. Kamu bisa membuka blokir kapan saja di sini."
      />
    );
  }

  return (
    <ul className="flex list-none flex-col gap-2">
      {blocks.map((block) => (
        <li
          key={block.blockedUserId}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4"
        >
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-medium text-foreground">
              {block.blockedUsername}
            </span>
            <span className="text-xs text-muted-foreground">
              Diblokir {formatRelativeId(block.createdAt)}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={busyId === block.blockedUserId}
            onClick={() => onUnblock(block.blockedUserId)}
          >
            {busyId === block.blockedUserId ? "Membuka..." : "Buka blokir"}
          </Button>
        </li>
      ))}
    </ul>
  );
}