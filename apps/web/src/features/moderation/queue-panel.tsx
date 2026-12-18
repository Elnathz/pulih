"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Flag, Gavel, MessageSquare, ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import {
  moderationErrorMessage,
  useDecideCase,
  useDismissReport,
  useModerationQueue,
} from "./moderation-api";
import { DecisionDialog, DismissDialog } from "./case-dialogs";
import {
  QUEUE_SCOPES,
  QUEUE_STATUS_OPTIONS,
  categoryLabel,
  contentStatusLabel,
  decisionOptionsFor,
  dismissalAllowed,
  excerpt,
  formatDateTimeId,
  reasonLabel,
  scopeLabel,
  type ModerationQueueItem,
  type ModerationQueueScope,
} from "./constants";

const DEFAULT_STATUS: Record<ModerationQueueScope, string> = {
  POST: "PENDING",
  COMMENT: "PENDING",
  REPORT: "OPEN",
};

function asId(value: unknown): string {
  // Swagger emits `Record<string, never>` for nullable uuid fields.
  return typeof value === "string" ? value : "";
}

interface QueuePanelProps {
  userId: string | null;
  onSanctionUser: (userId: string, username: string) => void;
}

/**
 * Moderation queue (`GET /moderation/queue`, WBS 3.4.1). Scope and status both
 * come from the server; the panel never filters locally, so a moderator sees
 * exactly what the API considers pending.
 */
export function QueuePanel({ userId, onSanctionUser }: QueuePanelProps) {
  const [scope, setScope] = React.useState<ModerationQueueScope>("POST");
  const [status, setStatus] = React.useState(DEFAULT_STATUS.POST);
  const [decisionItem, setDecisionItem] =
    React.useState<ModerationQueueItem | null>(null);
  const [dismissItem, setDismissItem] =
    React.useState<ModerationQueueItem | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const queue = useModerationQueue(userId, scope, status);
  const decide = useDecideCase(userId);
  const dismiss = useDismissReport(userId);

  const items = React.useMemo(
    () => queue.data?.pages.flatMap((page) => page.items) ?? [],
    [queue.data],
  );

  const tabs: readonly TabItem[] = QUEUE_SCOPES.map((item) => ({
    id: item.id,
    label: item.label,
  }));

  function changeScope(next: ModerationQueueScope) {
    setScope(next);
    setStatus(DEFAULT_STATUS[next]);
    setNotice(null);
  }

  function submitDecision(input: {
    decision: Parameters<typeof decide.mutate>[0]["decision"];
    reasonCode: Parameters<typeof decide.mutate>[0]["reasonCode"];
    note?: string;
  }) {
    if (!decisionItem) return;
    const isReport = decisionItem.scope === "REPORT";
    const targetType = isReport
      ? (decisionItem.targetType ?? "POST")
      : decisionItem.scope;
    const targetId = isReport ? asId(decisionItem.targetId) : decisionItem.id;
    if (targetType !== "POST" && targetType !== "COMMENT") return;

    decide.mutate(
      {
        targetType,
        targetId,
        decision: input.decision,
        reasonCode: input.reasonCode,
        ...(input.note ? { note: input.note } : {}),
        ...(isReport ? { reportId: decisionItem.id } : {}),
      },
      {
        onSuccess: () => {
          setDecisionItem(null);
          setNotice("Keputusan tersimpan di riwayat moderasi.");
        },
      },
    );
  }

  function submitDismiss(input: {
    reasonCode: Parameters<typeof dismiss.mutate>[0]["reasonCode"];
    note?: string;
  }) {
    if (!dismissItem) return;
    dismiss.mutate(
      {
        reportId: dismissItem.id,
        reasonCode: input.reasonCode,
        ...(input.note ? { note: input.note } : {}),
      },
      {
        onSuccess: () => {
          setDismissItem(null);
          setNotice("Laporan diabaikan dan ditutup.");
        },
      },
    );
  }

  return (
    <section className="flex flex-col gap-4" aria-label="Antrean moderasi">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Antrean</h2>
        <p className="text-sm text-muted-foreground">
          {QUEUE_SCOPES.find((item) => item.id === scope)?.description}
        </p>
      </div>

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-4 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      <Tabs
        items={tabs}
        value={scope}
        onValueChange={(value) => changeScope(value as ModerationQueueScope)}
        idPrefix="moderation-queue"
        className="gap-1.5 rounded-lg border border-border bg-muted/40 px-2 [&_button:hover]:bg-card/80"
      >
        {QUEUE_SCOPES.map((entry) => (
          <div
            key={entry.id}
            {...getTabPanelProps("moderation-queue", entry.id, scope === entry.id)}
          >
            {scope === entry.id ? (
              <div className="flex flex-col gap-4">
                <div className="flex w-full flex-col gap-1.5 sm:w-56">
                  <label
                    htmlFor="moderation-status"
                    className="text-sm font-medium text-foreground"
                  >
                    Status tinjauan
                  </label>
                  <Select
                    id="moderation-status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                  >
                    {QUEUE_STATUS_OPTIONS[scope].map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </div>

                {queue.isLoading ? (
                  <LoadingState label="Memuat antrean..." rows={3} />
                ) : queue.isError ? (
                  <ErrorState
                    title="Antrean gagal dimuat"
                    description={moderationErrorMessage(queue.error)}
                    onRetry={() => void queue.refetch()}
                  />
                ) : items.length === 0 ? (
                  <EmptyState
                    icon={
                      scope === "REPORT" ? (
                        <Flag className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <MessageSquare className="h-5 w-5" aria-hidden="true" />
                      )
                    }
                    title="Antrean kosong"
                    description={
                      status === "PENDING" || status === "OPEN"
                        ? "Tidak ada konten yang menunggu tinjauan saat ini. Cek filter status lain bila perlu."
                        : "Tidak ada konten dengan status ini."
                    }
                  />
                ) : (
                  <ul className="flex list-none flex-col gap-3">
                    {items.map((item) => (
                      <li key={`${item.scope}-${item.id}`}>
                        <QueueCard
                          item={item}
                          busy={decide.isPending || dismiss.isPending}
                          onDecision={() => {
                            decide.reset();
                            setDecisionItem(item);
                          }}
                          onDismiss={() => {
                            dismiss.reset();
                            setDismissItem(item);
                          }}
                          onSanction={() => {
                            const authorId =
                              item.scope === "REPORT"
                                ? asId(item.targetAuthorId)
                                : asId(item.authorId);
                            const author =
                              item.scope === "REPORT"
                                ? (item.targetAuthorUsername ?? "pengguna")
                                : (item.authorUsername ?? "pengguna");
                            if (authorId) onSanctionUser(authorId, author);
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                )}

                {queue.hasNextPage ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 w-full"
                    disabled={queue.isFetchingNextPage}
                    onClick={() => void queue.fetchNextPage()}
                  >
                    {queue.isFetchingNextPage ? "Memuat..." : "Muat antrean lain"}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </Tabs>

      <DecisionDialog
        key={`decision-${decisionItem?.scope ?? "none"}-${decisionItem?.id ?? "none"}`}
        open={Boolean(decisionItem)}
        onOpenChange={(open) => {
          if (!open) setDecisionItem(null);
        }}
        item={decisionItem}
        submitting={decide.isPending}
        errorMessage={decide.isError ? moderationErrorMessage(decide.error) : null}
        onSubmit={submitDecision}
      />
      <DismissDialog
        key={`dismiss-${dismissItem?.id ?? "none"}`}
        open={Boolean(dismissItem)}
        onOpenChange={(open) => {
          if (!open) setDismissItem(null);
        }}
        submitting={dismiss.isPending}
        errorMessage={dismiss.isError ? moderationErrorMessage(dismiss.error) : null}
        onSubmit={submitDismiss}
      />
    </section>
  );
}

interface QueueCardProps {
  item: ModerationQueueItem;
  busy: boolean;
  onDecision: () => void;
  onDismiss: () => void;
  onSanction: () => void;
}

function QueueCard({
  item,
  busy,
  onDecision,
  onDismiss,
  onSanction,
}: QueueCardProps) {
  const isReport = item.scope === "REPORT";
  // A report is only actionable while it is still OPEN and its target content
  // still accepts a decision; otherwise the dialog would open with no options.
  const targetStatus = isReport ? (item.targetStatus ?? "") : item.status;
  const canReview =
    decisionOptionsFor(targetStatus).length > 0 &&
    (!isReport || (Boolean(item.targetType) && item.status === "OPEN"));
  const canDismiss =
    isReport && dismissalAllowed(item.status) === true;

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/45 focus-within:border-primary/55 motion-reduce:transition-none">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{scopeLabel(item.scope)}</Badge>
        <Badge variant="secondary">
          {contentStatusLabel(item.status)}
        </Badge>
        {item.category ? (
          <Badge variant="outline">{categoryLabel(item.category)}</Badge>
        ) : null}
        {item.circle ? (
          <Badge variant="secondary">Lingkar {item.circle.title}</Badge>
        ) : null}
        <span className="ml-auto text-xs text-muted-foreground">
          {formatDateTimeId(item.createdAt)}
        </span>
      </div>

      {isReport ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-foreground">
            <span className="font-medium">Alasan laporan:</span>{" "}
            {reasonLabel(item.reasonCode)}
          </p>
          {item.reporterNote ? (
            <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              Catatan pelapor: {excerpt(item.reporterNote, 400)}
            </p>
          ) : null}
          <div className="flex flex-col gap-1 text-sm">
            <p className="text-muted-foreground">
              Konten milik{" "}
              <span className="font-medium text-foreground">
                {item.targetAuthorUsername ?? "pengguna"}
              </span>{" "}
              · status {contentStatusLabel(item.targetStatus)}
            </p>
            <p className="text-foreground">{excerpt(item.targetBody, 400)}</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1 text-sm">
          <p className="text-muted-foreground">
            Oleh{" "}
            <span className="font-medium text-foreground">
              {item.authorUsername ?? "pengguna"}
            </span>
            {item.scope === "COMMENT" && item.targetAuthorUsername ? (
              <>
                {" "}pada kiriman{" "}
                <span className="font-medium text-foreground">
                  {item.targetAuthorUsername}
                </span>
              </>
            ) : null}
          </p>
          {item.parentBody ? (
            <p className="border-l-2 border-border pl-3 text-xs text-muted-foreground">
              Membalas {item.parentAuthorUsername ?? "pengguna"}:{" "}
              {excerpt(item.parentBody, 160)}
            </p>
          ) : null}
          <p className="text-foreground">{excerpt(item.body, 400)}</p>
          {item.revision ? (
            <p className="text-xs text-muted-foreground">
              Revisi {item.revision}
            </p>
          ) : null}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {canReview ? (
          <Button
            type="button"
            size="sm"
            className="min-h-11 gap-2"
            disabled={busy}
            onClick={onDecision}
          >
            <Gavel className="h-4 w-4" aria-hidden="true" />
            Tinjau konten
          </Button>
        ) : null}
        {canDismiss ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={onDismiss}
          >
            Abaikan laporan
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-11 gap-2"
          disabled={busy}
          onClick={onSanction}
        >
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          Beri sanksi
        </Button>
        {item.scope !== "REPORT" && item.status === "APPROVED" && item.postId ? (
          <Button asChild size="sm" variant="ghost" className="min-h-11 gap-1">
            <Link href={`/cerita/${asId(item.postId)}`}>
              Lihat kiriman
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>
    </article>
  );
}
