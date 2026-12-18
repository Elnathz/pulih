"use client";

import * as React from "react";
import { Ellipsis, ImagePlus, MessageSquare, Send, X } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { KaryaAssignmentStatus } from "./constants";
import { ConversationPhoto, LocalPhoto, MessageBubble } from "./assignment-message-bubble";
import { useMessagingRealtime } from "./use-messaging-realtime";
import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_PAGE_LIMIT,
  MESSAGE_POLL_INTERVAL_MS,
  fetchConversationMessagesPage,
  fetchConversationMessage,
  messagingErrorMessage,
  useAssignmentConversation,
  useConversationInitialMessages,
  useMarkConversationRead,
  useSendConversationMessage,
  useChangeConversationMessage,
  validateMessageDraft,
  type ConversationItem,
  type MessageItem,
  type MessageListMeta,
  type OutgoingMessage,
} from "./messaging-api";

interface AssignmentMessagesPanelProps {
  assignmentId: string;
  assignmentStatus?: KaryaAssignmentStatus;
  userId: string | null;
  enabled?: boolean;
  headingLevel?: "h2" | "h3" | "h4";
  viewerProfileId?: string | null;
  embedded?: boolean;
}

const READ_RETRY_DELAY_MS = 10_000;
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const CHAT_DATE = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric",
});
type PendingMessage = OutgoingMessage & { createdAt: string; error?: string };

function isTerminalAssignmentStatus(status?: KaryaAssignmentStatus): boolean {
  return status === "PAID" || status === "CANCELLED" || status === "EXPIRED";
}

function mergeChronologicalMessages(items: MessageItem[]): MessageItem[] {
  const seen = new Map<string, MessageItem>();
  for (const item of items) {
    const previous = seen.get(item.id);
    if (previous?.removedAt && !item.removedAt) continue;
    if (!item.removedAt && previous?.editedAt && previous.editedAt > (item.editedAt ?? "")) continue;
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

function formatPhotoSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AssignmentMessagesPanel({
  assignmentId,
  assignmentStatus,
  userId,
  enabled = true,
  headingLevel = "h2",
  viewerProfileId,
  embedded = false,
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
      viewerProfileId={viewerProfileId}
      embedded={embedded}
      refetchConversation={conversationQuery.refetch}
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
  viewerProfileId,
  embedded,
  refetchConversation,
}: {
  assignmentId: string;
  assignmentStatus?: KaryaAssignmentStatus;
  conversation: ConversationItem;
  userId: string | null;
  enabled: boolean;
  headingLevel: "h2" | "h3" | "h4";
  viewerProfileId?: string | null;
  embedded: boolean;
  refetchConversation: () => Promise<unknown>;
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
  const [photo, setPhoto] = React.useState<File>();
  const [queue, setQueue] = React.useState<PendingMessage[]>([]);
  const [editingMessage, setEditingMessage] = React.useState<MessageItem | null>(null);
  const editingId = editingMessage?.id ?? null;
  const [menuMessage, setMenuMessage] = React.useState<MessageItem | null>(null);
  const [retracting, setRetracting] = React.useState<MessageItem | null>(null);
  const [clientError, setClientError] = React.useState<string | null>(null);
  const [readRetryTick, setReadRetryTick] = React.useState(0);

  const latestCursorRef = React.useRef<string | null>(null);
  const pollInFlightRef = React.useRef(false);
  const catchUpRef = React.useRef<() => Promise<void>>(async () => {});
  const messagesRef = React.useRef<HTMLUListElement>(null);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const keepAtEndRef = React.useRef(true);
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
      setQueue((prev) => prev.filter(({ clientMessageId }) => clientMessageId !== sent.clientMessageId));
    },
  );
  const changeMessage = useChangeConversationMessage(conversationId);

  function receiveMessage(message: MessageItem) {
    setNewerItems((previous) => mergeChronologicalMessages([...previous, message]));
    if (message.isMine) {
      setQueue((previous) => previous.filter(({ clientMessageId }) => clientMessageId !== message.clientMessageId));
    }
  }

  useMessagingRealtime(enabled ? conversationId : null, {
    onConnected: () => {
      void refetchInitialRef.current();
      void catchUpRef.current();
      void refetchConversation();
    },
    onMessage: (event) => {
      if (viewerProfileId) receiveMessage({ ...event, isMine: event.senderId === viewerProfileId });
      else void catchUpRef.current();
    },
    onChanged: (messageId) => {
      void fetchConversationMessage(conversationId, messageId).then(receiveMessage).catch(() => {
        void refetchInitialRef.current();
      });
    },
    onRead: (event) => {
      if (!viewerProfileId || !event.userId || event.userId !== viewerProfileId) {
        void refetchConversation();
      }
    },
  });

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

  React.useEffect(() => {
    const list = messagesRef.current;
    if (list && keepAtEndRef.current) list.scrollTop = list.scrollHeight;
  }, [messages.length, queue.length]);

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

    catchUpRef.current = pollOnce;
    return () => {
      window.clearInterval(timer);
      catchUpRef.current = async () => {};
    };
  }, [enabled, userId, conversationId]);

  // Pick the newest incoming message (even if followed by the caller's own
  // message), record its id only after POST /read succeeds, and back off on failure.
  const latestIncomingMessage = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (!messages[i].isMine && !messages[i].removedAt) {
        return messages[i];
      }
    }
    return null;
  }, [messages]);

  React.useEffect(() => {
    if (!enabled || !conversationId || !latestIncomingMessage) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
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

  React.useEffect(() => {
    function checkUnread() { setReadRetryTick((tick) => tick + 1); }
    document.addEventListener("visibilitychange", checkUnread);
    return () => document.removeEventListener("visibilitychange", checkUnread);
  }, []);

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

  function post(message: PendingMessage) {
    setQueue((previous) => [
      ...previous.filter(({ clientMessageId }) => clientMessageId !== message.clientMessageId),
      { ...message, error: undefined },
    ]);
    void sendMessage.mutateAsync(message).catch((error: unknown) => {
      setQueue((previous) => previous.map((item) => item.clientMessageId === message.clientMessageId
        ? { ...item, error: messagingErrorMessage(error) }
        : item));
    });
  }

  function submitDraft() {
    if (!canWrite) return;
    const validationError = photo && !draft.trim() ? null : validateMessageDraft(draft);
    if (validationError) {
      setClientError(validationError);
      return;
    }
    setClientError(null);
    if (editingId) {
      changeMessage.mutate({ id: editingId, text: draft }, {
        onSuccess: (message) => {
          receiveMessage(message);
          setEditingMessage(null);
          setDraft("");
        },
        onError: (error) => setClientError(messagingErrorMessage(error)),
      });
      return;
    }
    const outgoing: PendingMessage = {
      text: draft, photo, createdAt: new Date().toISOString(), clientMessageId: crypto.randomUUID(),
    };
    keepAtEndRef.current = true;
    post(outgoing);
    setDraft("");
    setPhoto(undefined);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitDraft();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && editingId) {
      event.preventDefault();
      setEditingMessage(null);
      setDraft("");
      setClientError(null);
      return;
    }
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canWrite && !changeMessage.isPending) {
        submitDraft();
      }
    }
  }

  const canWrite =
    conversation.canWrite && !isTerminalAssignmentStatus(assignmentStatus);
  const peerRead = conversation.peerReadThrough;

  const rendered = messages.reduce<React.ReactNode[]>((rows, message, index) => {
    const date = CHAT_DATE.format(new Date(message.createdAt));
    const prior = messages[index - 1];
    if (!prior || CHAT_DATE.format(new Date(prior.createdAt)) !== date) {
      rows.push(
        <li
          key={`date-${message.id}`}
          className="my-1 self-center rounded-full border border-border/70 bg-card/90 px-3 py-0.5 text-[11px] font-medium text-muted-foreground shadow-2xs"
        >
          {date}
        </li>,
      );
    }
    const read = peerRead && (message.createdAt < peerRead.createdAt
      || (message.createdAt === peerRead.createdAt && message.id <= peerRead.messageId));
    rows.push(
      <MessageBubble
        key={message.id}
        text={message.text}
        date={message.createdAt}
        outgoing={message.isMine}
        status={message.isMine ? (read ? "read" : "sent") : undefined}
        edited={Boolean(message.editedAt)}
        removed={Boolean(message.removedAt)}
        actions={canWrite && message.isMine && !message.removedAt ? (
          <Button
            type="button"
            variant="ghost"
            aria-label="Opsi pesan"
            className="size-11 shrink-0 rounded-full p-0 text-muted-foreground opacity-100 transition-opacity hover:text-foreground focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
            onClick={() => setMenuMessage(message)}
          >
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button>
        ) : undefined}
      >
        {message.photo && !message.removedAt && (
          <ConversationPhoto userId={userId} conversationId={conversationId} messageId={message.id} />
        )}
      </MessageBubble>,
    );
    return rows;
  }, []);
  const unsavedMessages = queue.filter((queued) => !messages.some((message) =>
    message.isMine && message.clientMessageId === queued.clientMessageId,
  ));

  return (
    <section
      className={cn(
        "flex min-h-0 min-w-0 flex-col overflow-hidden bg-card",
        embedded ? "flex-1" : "rounded-2xl border border-border shadow-[var(--card-shadow)]",
      )}
      aria-labelledby={headingId}
    >
      <HeadingTag id={headingId} className="sr-only">Pesan</HeadingTag>
      {hasOlder && (
        <div className="flex flex-col items-center border-b border-border bg-card/90 px-3 py-2">
          <Button type="button" variant="outline" size="sm" className="min-h-11 rounded-full px-4" disabled={loadingOlder}
            onClick={() => { keepAtEndRef.current = false; void loadOlderMessages(); }}>
            {loadingOlder ? "Memuat..." : "Muat pesan sebelumnya"}
          </Button>
          {olderError && <FieldMessage invalid role="alert">{olderError}</FieldMessage>}
        </div>
      )}
      <div className={cn("flex min-h-0 flex-1 flex-col bg-muted/45")}>
        {messagesQuery.isLoading && rendered.length === 0 && unsavedMessages.length === 0 ? (
          <div className="p-4"><LoadingState label="Memuat pesan..." rows={2} /></div>
        ) : messagesQuery.isError && rendered.length === 0 && unsavedMessages.length === 0 ? (
          <div className="p-4"><ErrorState
            title="Pesan gagal dimuat"
            description={messagingErrorMessage(messagesQuery.error)}
            onRetry={() => void messagesQuery.refetch()}
          /></div>
        ) : rendered.length === 0 && unsavedMessages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <EmptyState icon={<MessageSquare aria-hidden="true" />} title="Belum ada pesan"
              description={canWrite ? "Mulai percakapan tentang pekerjaan ini." : "Belum ada pesan tersimpan untuk tugas ini."} />
          </div>
        ) : (
          <ul
            ref={messagesRef}
            role="log"
            aria-live="polite"
            aria-label="Riwayat pesan diskusi"
            className={cn(
              "flex list-none flex-col gap-2 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 sm:py-4",
              embedded ? "min-h-0 flex-1" : "max-h-[min(56dvh,38rem)] min-h-52",
            )}
            onScroll={(event) => {
              const list = event.currentTarget;
              keepAtEndRef.current = list.scrollHeight - list.clientHeight - list.scrollTop < 56;
            }}
          >
            {rendered}
            {unsavedMessages.map((item) => (
              <MessageBubble key={item.clientMessageId} text={item.text} date={item.createdAt} outgoing
                status={item.error ? "failed" : "sending"} onRetry={canWrite ? () => post(item) : undefined}>
                {item.photo && <LocalPhoto file={item.photo} />}
                {item.error && <p className="mt-1 text-xs text-destructive" role="alert">{item.error}</p>}
              </MessageBubble>
            ))}
          </ul>
        )}
      </div>
      {!canWrite ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/35 px-4 py-3 text-xs text-muted-foreground sm:text-sm" role="status">
          <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-foreground">
            {conversationStatusLabel(conversation, false)}
          </span>
          <span>{readOnlyReason(conversation, assignmentStatus)}</span>
        </div>
      ) : (
        <form className="space-y-2 border-t border-border bg-card px-2.5 py-2.5 sm:px-3.5 sm:py-3" onSubmit={handleSubmit} noValidate>
          {editingMessage && (
            <div className="flex items-center justify-between gap-2 rounded-xl border-l-2 border-primary bg-secondary/75 px-3 py-1.5 text-xs sm:text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-primary">Menyunting pesan</p>
                <p className="truncate text-xs text-muted-foreground">
                  {editingMessage.text || "Tambahkan keterangan untuk foto"}
                </p>
              </div>
              <Button type="button" variant="ghost" aria-label="Batal menyunting pesan" className="size-11 shrink-0 rounded-full p-0"
                onClick={() => { setEditingMessage(null); setDraft(""); setClientError(null); }}>
                <X aria-hidden="true" className="size-4" />
              </Button>
            </div>
          )}
          {photo && (
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/60 p-2.5">
              <LocalPhoto file={photo} className="mb-0 max-h-24 w-auto shrink-0" />
              <div className="min-w-0 flex-1 space-y-1 text-xs">
                <p className="truncate font-medium text-foreground">{photo.name}</p>
                <p className="text-muted-foreground tabular-nums">{formatPhotoSize(photo.size)}</p>
                <p className="text-muted-foreground">
                  Berkas hasil tugas (PDF/dokumen) tetap dikirim lewat halaman detail tugas.
                </p>
              </div>
              <Button type="button" variant="ghost" aria-label="Batalkan foto" className="size-11 shrink-0 rounded-full p-0" onClick={() => setPhoto(undefined)}>
                <X aria-hidden="true" className="size-4" />
              </Button>
            </div>
          )}
          <div className="flex items-end gap-1.5 sm:gap-2">
            {!editingId && (
              <>
                <input type="file" ref={fileRef} hidden accept="image/jpeg,image/png" onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  if (!["image/jpeg", "image/png"].includes(file.type) || file.size === 0 || file.size > PHOTO_MAX_BYTES) {
                    setClientError("Pilih foto JPEG atau PNG dengan ukuran maksimal 5 MB.");
                    return;
                  }
                  setClientError(null);
                  setPhoto(file);
                }} />
                <Button
                  type="button"
                  variant="ghost"
                  aria-label="Tambah foto"
                  title="Kirim foto JPEG/PNG (maks. 5 MB)"
                  className="size-11 shrink-0 rounded-full p-0 text-muted-foreground hover:bg-secondary hover:text-primary"
                  onClick={() => fileRef.current?.click()}
                >
                  <ImagePlus aria-hidden="true" className="size-5" />
                </Button>
              </>
            )}
            <label htmlFor={inputId} className="sr-only">Tulis pesan</label>
            <Textarea
              ref={inputRef}
              id={inputId}
              rows={1}
              maxLength={MESSAGE_MAX_LENGTH}
              value={draft}
              aria-invalid={Boolean(clientError)}
              placeholder={photo ? "Tambahkan keterangan foto (opsional)..." : "Tulis pesan..."}
              className="field-sizing-content max-h-28 min-h-11 min-w-0 resize-none rounded-2xl border-border/90 bg-muted/40 px-3.5 py-2.5 focus-visible:bg-card"
              onChange={(event) => { setDraft(event.target.value); if (clientError) setClientError(null); }}
              onKeyDown={handleKeyDown}
            />
            <Button
              type="submit"
              aria-label={editingId ? "Simpan suntingan" : "Kirim pesan"}
              title={editingId ? "Simpan suntingan" : "Kirim pesan"}
              className="size-11 shrink-0 rounded-full p-0 shadow-[var(--control-shadow)]"
              disabled={changeMessage.isPending}
            >
              <Send aria-hidden="true" className="size-4" />
            </Button>
          </div>
          {draft.length >= 750 && (
            <p className="text-right text-[11px] text-muted-foreground tabular-nums">
              {draft.length.toLocaleString("id-ID")}/{MESSAGE_MAX_LENGTH.toLocaleString("id-ID")} karakter
            </p>
          )}
          {clientError && <FieldMessage invalid role="alert">{clientError}</FieldMessage>}
        </form>
      )}
      <Dialog open={Boolean(menuMessage)} onOpenChange={(open) => { if (!open) setMenuMessage(null); }}>
        <DialogContent>
          <DialogTitle>Opsi pesan</DialogTitle>
          <DialogDescription>Pilih tindakan untuk pesan yang kamu kirim.</DialogDescription>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="min-h-11" disabled={!canWrite} onClick={() => {
              if (!menuMessage) return;
              setPhoto(undefined);
              setClientError(null);
              setDraft(menuMessage.text);
              setEditingMessage(menuMessage);
              setMenuMessage(null);
              requestAnimationFrame(() => inputRef.current?.focus());
            }}>Sunting</Button>
            <Button type="button" variant="ghost" className="min-h-11 text-destructive" disabled={!canWrite} onClick={() => {
              changeMessage.reset();
              setRetracting(menuMessage);
              setMenuMessage(null);
            }}>Tarik pesan</Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(retracting)} onOpenChange={(open) => { if (!open && !changeMessage.isPending) setRetracting(null); }}>
        <DialogContent>
          <DialogTitle>Tarik pesan?</DialogTitle>
          <DialogDescription>Isi pesan akan diganti tanda “Pesan ditarik” di kedua sisi percakapan.</DialogDescription>
          {changeMessage.isError && <FieldMessage invalid role="alert">{messagingErrorMessage(changeMessage.error)}</FieldMessage>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild><Button type="button" variant="outline" disabled={changeMessage.isPending}>Batal</Button></DialogClose>
            <Button type="button" variant="destructive" disabled={changeMessage.isPending || !canWrite} onClick={() => {
              if (!retracting) return;
              changeMessage.mutate({ id: retracting.id }, {
                onSuccess: (message) => { receiveMessage(message); setRetracting(null); },
              });
            }}>Tarik pesan</Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
