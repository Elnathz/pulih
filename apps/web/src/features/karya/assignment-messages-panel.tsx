"use client";

import * as React from "react";
import { MessageSquare, Send } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTimeId } from "@/lib/format";
import type { KaryaAssignmentStatus } from "./constants";
import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_PAGE_LIMIT,
  MESSAGE_POLL_INTERVAL_MS,
  fetchConversationMessagesPage,
  messagingErrorMessage,
  useAssignmentConversation,
  useConversationInitialMessages,
  useMarkConversationRead,
  useSendConversationMessage,
  validateMessageDraft,
  type ConversationItem,
  type MessageItem,
  type MessageListMeta,
} from "./messaging-api";

interface AssignmentMessagesPanelProps {
  assignmentId: string;
  assignmentStatus?: KaryaAssignmentStatus;
  userId: string | null;
  enabled?: boolean;
  headingLevel?: "h2" | "h3" | "h4";
}

const READ_RETRY_DELAY_MS = 10_000;

function isTerminalAssignmentStatus(status?: KaryaAssignmentStatus): boolean {
  return status === "PAID" || status === "CANCELLED" || status === "EXPIRED";
}

function mergeChronologicalMessages(items: MessageItem[]): MessageItem[] {
  const seen = new Map<string, MessageItem>();
  for (const item of items) {
    seen.set(item.id, item);
  }
  return [...seen.values()].sort((a, b) => {
    if (a.createdAt !== b.createdAt) {
      return a.createdAt < b.createdAt ? -1 : 1;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

function conversationStatusLabel(
  conversation: ConversationItem,
  canWrite: boolean,
): string {
  if (conversation.status === "CLOSED") return "Ditutup";
  return canWrite ? "Aktif" : "Hanya baca";
}

function readOnlyReason(
  conversation: ConversationItem,
  assignmentStatus?: KaryaAssignmentStatus,
): string {
  if (conversation.status === "CLOSED") {
    return "Diskusi ini telah ditutup sehingga pesan baru tidak dapat dikirim.";
  }
  if (assignmentStatus === "PAID") {
    return "Diskusi berstatus hanya-baca karena pembayaran tugas sudah dikonfirmasi selesai. Riwayat pesan tetap dapat dibaca.";
  }
  if (assignmentStatus === "CANCELLED") {
    return "Diskusi berstatus hanya-baca karena tugas ini dibatalkan. Riwayat pesan tetap dapat dibaca.";
  }
  if (assignmentStatus === "EXPIRED") {
    return "Diskusi berstatus hanya-baca karena tenggat tugas sudah berakhir. Riwayat pesan tetap dapat dibaca.";
  }
  return "Diskusi ini berstatus hanya-baca. Riwayat pesan tetap dapat dibaca.";
}

export function AssignmentMessagesPanel({
  assignmentId,
  assignmentStatus,
  userId,
  enabled = true,
  headingLevel = "h2",
}: AssignmentMessagesPanelProps) {
  const conversationQuery = useAssignmentConversation(
    userId,
    assignmentId,
    enabled,
  );
  const conversation = conversationQuery.data ?? null;

  if (conversationQuery.isLoading) {
    return <LoadingState label="Menyiapkan diskusi tugas..." rows={3} />;
  }

  if (conversationQuery.isError) {
    return (
      <ErrorState
        title="Diskusi tugas gagal dimuat"
        description={messagingErrorMessage(conversationQuery.error)}
        onRetry={() => void conversationQuery.refetch()}
      />
    );
  }

  if (!conversation) {
    return null;
  }

  return (
    <AssignmentMessagesThread
      key={`${assignmentId}:${conversation.id}`}
      assignmentId={assignmentId}
      assignmentStatus={assignmentStatus}
      conversation={conversation}
      userId={userId}
      enabled={enabled}
      headingLevel={headingLevel}
    />
  );
}

function AssignmentMessagesThread({
  assignmentId,
  assignmentStatus,
  conversation,
  userId,
  enabled,
  headingLevel,
}: {
  assignmentId: string;
  assignmentStatus?: KaryaAssignmentStatus;
  conversation: ConversationItem;
  userId: string | null;
  enabled: boolean;
  headingLevel: "h2" | "h3" | "h4";
}) {
  const HeadingTag = headingLevel;
  const headingId = `diskusi-tugas-${assignmentId}`;
  const inputId = `pesan-tugas-${assignmentId}`;
  const conversationId = conversation.id;

  const [olderItems, setOlderItems] = React.useState<MessageItem[]>([]);
  const [olderMeta, setOlderMeta] = React.useState<MessageListMeta | null>(null);
  const [loadingOlder, setLoadingOlder] = React.useState(false);
  const [olderError, setOlderError] = React.useState<string | null>(null);

  const [newerItems, setNewerItems] = React.useState<MessageItem[]>([]);
  const [draft, setDraft] = React.useState("");
  const [clientError, setClientError] = React.useState<string | null>(null);
  const [readRetryTick, setReadRetryTick] = React.useState(0);

  const latestCursorRef = React.useRef<string | null>(null);
  const pollInFlightRef = React.useRef(false);
  const acknowledgedReadIdRef = React.useRef<string | null>(null);
  const readInFlightRef = React.useRef<string | null>(null);
  const mountedRef = React.useRef(true);
  const failedReadRetryRef = React.useRef<{
    id: string;
    nextRetryAt: number;
  } | null>(null);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const messagesQuery = useConversationInitialMessages(
    userId,
    conversationId,
    enabled,
  );
  const refetchInitialRef = React.useRef(messagesQuery.refetch);
  React.useEffect(() => {
    refetchInitialRef.current = messagesQuery.refetch;
  }, [messagesQuery.refetch]);

  React.useEffect(() => {
    const next = messagesQuery.data?.meta.nextCursor;
    if (next && !latestCursorRef.current) {
      latestCursorRef.current = next;
    }
  }, [messagesQuery.data?.meta.nextCursor]);

  const sendMessage = useSendConversationMessage(
    userId,
    assignmentId,
    conversationId,
    (sent) => {
      setNewerItems((prev) => mergeChronologicalMessages([...prev, sent]));
      setDraft("");
      setClientError(null);
    },
  );

  const markRead = useMarkConversationRead(userId, assignmentId, conversationId);
  const markReadMutateAsyncRef = React.useRef(markRead.mutateAsync);
  React.useEffect(() => {
    markReadMutateAsyncRef.current = markRead.mutateAsync;
  }, [markRead.mutateAsync]);

  const messages = React.useMemo(
    () =>
      mergeChronologicalMessages([
        ...olderItems,
        ...(messagesQuery.data?.items ?? []),
        ...newerItems,
      ]),
    [olderItems, messagesQuery.data?.items, newerItems],
  );

  const roleByUserId = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const participant of conversation.participants ?? []) {
      map.set(participant.userId, participant.roleLabel);
    }
    return map;
  }, [conversation.participants]);

  // Light REST polling while mounted and visible. Dependencies stay strictly on
  // conversation identity so typing in the draft never resets the 10s interval,
  // and `pollInFlightRef` serializes slow responses so cursors never overlap.
  React.useEffect(() => {
    if (!enabled || !userId || !conversationId) return;

    const pollOnce = async () => {
      if (pollInFlightRef.current) return;
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      pollInFlightRef.current = true;
      try {
        const cursor = latestCursorRef.current;
        if (!cursor) {
          await refetchInitialRef.current();
          return;
        }
        const page = await fetchConversationMessagesPage(conversationId, {
          limit: MESSAGE_PAGE_LIMIT,
          cursor,
        });
        if (page.items.length > 0) {
          setNewerItems((prev) =>
            mergeChronologicalMessages([...prev, ...page.items]),
          );
          if (page.meta.nextCursor) {
            latestCursorRef.current = page.meta.nextCursor;
          }
        }
      } catch {
        // Polling stays quiet on transient drops; explicit retry remains on initial load.
      } finally {
        pollInFlightRef.current = false;
      }
    };

    const timer = window.setInterval(() => {
      void pollOnce();
    }, MESSAGE_POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [enabled, userId, conversationId]);

  // Pick the newest incoming message (even if followed by the caller's own
  // message), record its id only after POST /read succeeds, and back off on failure.
  const latestIncomingMessage = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (!messages[i].isMine) {
        return messages[i];
      }
    }
    return null;
  }, [messages]);

  React.useEffect(() => {
    if (!enabled || !conversationId || !latestIncomingMessage) return;
    const targetId = latestIncomingMessage.id;
    if (acknowledgedReadIdRef.current === targetId) return;
    // Serialize all POST /read requests: if another read receipt is in flight
    // (e.g. for an earlier M1 while M2 arrived), wait for it to settle so an
    // older response cannot overwrite a newer server anchor.
    if (readInFlightRef.current !== null) return;

    const arrivedViaPoll = newerItems.some((item) => item.id === targetId);
    const hasUnread = conversation.unreadCount > 0;
    if (!hasUnread && !arrivedViaPoll) return;

    const failed = failedReadRetryRef.current;
    if (failed && failed.id === targetId) {
      const remainingMs = failed.nextRetryAt - Date.now();
      if (remainingMs > 0) {
        const retryTimer = window.setTimeout(() => {
          setReadRetryTick((tick) => tick + 1);
        }, remainingMs);
        return () => window.clearTimeout(retryTimer);
      }
    }

    readInFlightRef.current = targetId;
    void (async () => {
      try {
        await markReadMutateAsyncRef.current(targetId);
        acknowledgedReadIdRef.current = targetId;
        if (failedReadRetryRef.current?.id === targetId) {
          failedReadRetryRef.current = null;
        }
      } catch {
        failedReadRetryRef.current = {
          id: targetId,
          nextRetryAt: Date.now() + READ_RETRY_DELAY_MS,
        };
      } finally {
        if (readInFlightRef.current === targetId) {
          readInFlightRef.current = null;
        }
        // Re-evaluate whether a newer incoming message arrived while this
        // request was pending, or schedule the controlled retry timer on error.
        if (mountedRef.current) {
          setReadRetryTick((tick) => tick + 1);
        }
      }
    })();
  }, [
    enabled,
    conversationId,
    conversation.unreadCount,
    latestIncomingMessage,
    newerItems,
    readRetryTick,
  ]);

  const effectiveMeta = olderMeta ?? messagesQuery.data?.meta;
  const hasOlder = Boolean(effectiveMeta?.hasMore && effectiveMeta.prevCursor);
  const prevCursor = effectiveMeta?.prevCursor;

  async function loadOlderMessages() {
    if (!conversationId || !prevCursor || loadingOlder) return;
    setLoadingOlder(true);
    setOlderError(null);
    try {
      const page = await fetchConversationMessagesPage(conversationId, {
        limit: MESSAGE_PAGE_LIMIT,
        before: prevCursor,
      });
      setOlderItems((prev) =>
        mergeChronologicalMessages([...page.items, ...prev]),
      );
      setOlderMeta(page.meta);
    } catch (error) {
      setOlderError(messagingErrorMessage(error));
    } finally {
      setLoadingOlder(false);
    }
  }

  function submitDraft() {
    const validationError = validateMessageDraft(draft);
    if (validationError) {
      setClientError(validationError);
      return;
    }
    setClientError(null);
    sendMessage.mutate(draft);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitDraft();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (canWrite && !sendMessage.isPending) {
        submitDraft();
      }
    }
  }

  const participants = conversation.participants ?? [];
  const canWrite =
    conversation.canWrite && !isTerminalAssignmentStatus(assignmentStatus);
  const submitError =
    clientError ??
    (sendMessage.isError ? messagingErrorMessage(sendMessage.error) : null);

  return (
    <section
      className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
      aria-labelledby={headingId}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <HeadingTag
            id={headingId}
            className="text-lg font-semibold text-foreground"
          >
            Diskusi tugas
          </HeadingTag>
          <p className="text-sm text-muted-foreground">
            Ruang koordinasi khusus untuk pekerjaan ini, bukan pesan pribadi
            antarpengguna.
          </p>
        </div>
        <Badge variant={canWrite ? "secondary" : "outline"}>
          {conversationStatusLabel(conversation, canWrite)}
        </Badge>
      </header>

      {participants.length > 0 ? (
        <ul
          className="flex list-none flex-wrap gap-2"
          aria-label="Pihak dalam diskusi"
        >
          {participants.map((participant) => (
            <li
              key={participant.userId}
              className="rounded-md border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground"
            >
              <span className="font-medium text-foreground">
                {participant.roleLabel}
              </span>{" "}
              <span>@{participant.username}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {messagesQuery.isLoading ? (
        <LoadingState label="Memuat riwayat pesan..." rows={3} />
      ) : messagesQuery.isError ? (
        <ErrorState
          title="Riwayat pesan gagal dimuat"
          description={messagingErrorMessage(messagesQuery.error)}
          onRetry={() => void messagesQuery.refetch()}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {hasOlder ? (
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 w-fit"
                disabled={loadingOlder}
                onClick={() => void loadOlderMessages()}
              >
                {loadingOlder ? "Memuat pesan lama..." : "Muat pesan sebelumnya"}
              </Button>
              {olderError ? (
                <FieldMessage invalid role="alert">
                  {olderError}
                </FieldMessage>
              ) : null}
            </div>
          ) : null}

          {messages.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
              title="Belum ada pesan"
              description={
                canWrite
                  ? "Gunakan ruang ini untuk menanyakan rincian hasil atau jadwal penyerahan tugas."
                  : "Tidak ada riwayat pesan pada diskusi tugas ini."
              }
            />
          ) : (
            <ul
              className="flex max-h-96 list-none flex-col gap-2.5 overflow-y-auto overscroll-contain rounded-md border border-border bg-background p-3"
              role="log"
              aria-live="polite"
              aria-label="Riwayat pesan diskusi"
            >
              {messages.map((message) => {
                const senderRole = roleByUserId.get(message.senderId);
                return (
                  <li
                    key={message.id}
                    className={
                      message.isMine
                        ? "flex max-w-[85%] min-w-0 flex-col gap-1 self-end rounded-lg border border-border bg-secondary px-3.5 py-2.5 text-secondary-foreground"
                        : "flex max-w-[85%] min-w-0 flex-col gap-1 self-start rounded-lg border border-border bg-muted px-3.5 py-2.5 text-foreground"
                    }
                  >
                    <div className="flex flex-wrap items-baseline gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {message.isMine
                          ? "Kamu"
                          : senderRole
                            ? `${senderRole} (@${message.senderUsername})`
                            : `@${message.senderUsername}`}
                      </span>
                      <span>{formatDateTimeId(message.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                      {message.text}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {!canWrite ? (
        <div
          className="rounded-md border border-border bg-muted px-3.5 py-3 text-sm text-muted-foreground"
          role="status"
        >
          {readOnlyReason(conversation, assignmentStatus)}
        </div>
      ) : null}

      <form className="flex flex-col gap-2" onSubmit={handleSubmit} noValidate>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-foreground"
          >
            Tulis pesan
          </label>
          <span className="text-xs text-muted-foreground">
            {draft.length}/{MESSAGE_MAX_LENGTH}
          </span>
        </div>
        <Textarea
          id={inputId}
          rows={3}
          maxLength={MESSAGE_MAX_LENGTH}
          value={draft}
          disabled={!canWrite || sendMessage.isPending}
          aria-invalid={Boolean(submitError)}
          placeholder={
            canWrite
              ? "Tulis pertanyaan atau pembaruan tugas..."
              : "Kolom kirim dinonaktifkan karena diskusi hanya-baca."
          }
          onChange={(event) => {
            setDraft(event.target.value);
            if (clientError) setClientError(null);
          }}
          onKeyDown={handleKeyDown}
        />
        {submitError ? (
          <FieldMessage invalid role="alert">
            {submitError}
          </FieldMessage>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-xs text-muted-foreground">
            Tanpa karakter &lt; atau &gt;. Tekan Ctrl+Enter untuk mengirim cepat.
          </p>
          <Button
            type="submit"
            className="min-h-11 gap-2"
            disabled={!canWrite || sendMessage.isPending}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {sendMessage.isPending ? "Mengirim..." : "Kirim pesan"}
          </Button>
        </div>
      </form>
    </section>
  );
}
