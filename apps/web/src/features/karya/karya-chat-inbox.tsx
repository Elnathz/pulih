"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { Button } from "@/components/ui/button";
import { getTabPanelProps, Tabs } from "@/components/ui/tabs";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { cn } from "@/lib/utils";
import {
  messagingErrorMessage,
  useConversationList,
  type ConversationItem,
} from "./messaging-api";

export type KaryaChatViewer = "partner" | "worker";

const CHAT_TABS = [
  { id: "active", label: "Aktif" },
  { id: "history", label: "Riwayat" },
] as const;

const DAY_KEY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const SHORT_TIME = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
});

const SHORT_DATE = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
});

export function formatChatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (DAY_KEY.format(date) === DAY_KEY.format(now)) {
    return SHORT_TIME.format(date);
  }
  return SHORT_DATE.format(date);
}

export function cleanContextTitle(title: string): string {
  return title.replace(/^Karya:\s*/i, "");
}

export function chatRoomHref(viewer: KaryaChatViewer, assignmentId: string): string {
  const encoded = encodeURIComponent(assignmentId);
  return viewer === "partner"
    ? `/partner/chat/${encoded}`
    : `/karya/saya/${encoded}/diskusi`;
}

export function peerInitial(name: string): string {
  const cleaned = name.replace(/^@+/, "").trim();
  return Array.from(cleaned)[0]?.toLocaleUpperCase("id") ?? "K";
}

export function filterKaryaConversations(
  items: readonly ConversationItem[],
  profileId: string | undefined,
  viewer: KaryaChatViewer,
): ConversationItem[] {
  if (!profileId) return [];
  const expectedRole = viewer === "partner" ? "Mitra" : "Peserta";
  return items.filter(
    (room) =>
      room.kind === "JOB" &&
      Boolean(room.assignmentId) &&
      room.participants.some(
        ({ userId, roleLabel }) => userId === profileId && roleLabel === expectedRole,
      ),
  );
}

function ConversationRow({
  room,
  viewer,
  profileId,
  active = false,
  compact = false,
}: {
  room: ConversationItem;
  viewer: KaryaChatViewer;
  profileId: string | undefined;
  active?: boolean;
  compact?: boolean;
}) {
  const peer = room.participants.find(({ userId }) => userId !== profileId);
  const peerName = peer?.username ?? (viewer === "partner" ? "Pekerja Karya" : "Mitra Karya");
  const title = cleanContextTitle(room.contextTitle);
  const href = chatRoomHref(viewer, room.assignmentId!);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
        compact ? "px-3 py-2.5" : "px-4 py-3.5 sm:px-5",
        active ? "bg-secondary/80" : "hover:bg-secondary/45",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid shrink-0 place-items-center rounded-full font-semibold",
          compact ? "size-10 text-sm" : "size-11 text-sm",
          active
            ? "bg-primary text-primary-foreground"
            : room.unreadCount > 0
              ? "bg-accent text-accent-foreground ring-1 ring-primary/20"
              : "bg-secondary text-secondary-foreground",
        )}
      >
        {peerInitial(peerName)}
      </span>

      <div className="min-w-0 space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className={cn("truncate text-sm font-semibold text-foreground", !compact && "sm:text-[15px]")}>
            {title}
          </p>
        </div>
        <p className="truncate text-xs text-muted-foreground sm:text-sm">
          <span className="font-medium text-foreground/80">@{peerName}</span>
          {room.lastMessageAt && (
            <>
              {" · "}
              <time dateTime={room.lastMessageAt}>{formatChatTimestamp(room.lastMessageAt)}</time>
            </>
          )}
        </p>
      </div>

      <span className="flex shrink-0 items-center gap-2 self-center text-xs">
        {room.unreadCount > 0 ? (
          <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
            {room.unreadCount}
            <span className="sr-only"> belum dibaca</span>
          </span>
        ) : !room.canWrite ? (
          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            Hanya baca
          </span>
        ) : null}
        {!compact && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
      </span>
    </Link>
  );
}

export function KaryaChatInbox({
  viewer,
  embedded = false,
}: {
  viewer: KaryaChatViewer;
  embedded?: boolean;
}) {
  const session = useSession();
  const userId = session.status === "masuk" ? session.userId : null;
  const profile = useProfile(userId);
  const conversations = useConversationList(userId);
  const profileId = profile.data?.id;
  const [tab, setTab] = React.useState("active");

  const scoped = filterKaryaConversations(conversations.data ?? [], profileId, viewer);
  const rooms = scoped.filter(({ canWrite }) => canWrite === (tab === "active"));

  const isPartner = viewer === "partner";
  const idPrefix = isPartner ? "chat-mitra" : "chat-pekerja";

  const content = (
    <div className="flex min-w-0 flex-col gap-4">
      {!embedded && (
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Chat</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {isPartner
                ? "Percakapan dengan pekerja Karya."
                : "Percakapan dengan mitra untuk tugas Karya yang sedang kamu kerjakan."}
            </p>
          </div>
          {rooms.length > 0 && isPartner && (
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/partner/hasil-masuk">Buka hasil masuk</Link>
            </Button>
          )}
        </header>
      )}

      <Tabs items={CHAT_TABS} idPrefix={idPrefix} value={tab} onValueChange={setTab}>
        {CHAT_TABS.filter(({ id }) => id !== tab).map(({ id }) => (
          <div key={id} {...getTabPanelProps(idPrefix, id, false)} />
        ))}
        <div {...getTabPanelProps(idPrefix, tab, true)}>
          {session.loading || profile.isLoading || conversations.isLoading ? (
            <LoadingState label="Memuat percakapan..." rows={3} />
          ) : !userId || profile.isError || conversations.isError ? (
            <ErrorState
              title="Percakapan gagal dimuat"
              description={
                userId
                  ? messagingErrorMessage(profile.error ?? conversations.error)
                  : isPartner
                    ? "Masuk dengan akun mitra untuk membuka chat."
                    : "Masuk dengan akunmu untuk membuka chat tugas."
              }
              onRetry={
                userId
                  ? () => void Promise.all([profile.refetch(), conversations.refetch()])
                  : undefined
              }
            />
          ) : rooms.length === 0 ? (
            <EmptyState
              icon={<MessageSquare aria-hidden="true" />}
              title={tab === "active" ? "Belum ada percakapan" : "Belum ada riwayat percakapan"}
              description={
                tab === "active"
                  ? isPartner
                    ? "Pilih Diskusi tugas di Hasil masuk untuk memulai chat dengan pekerja."
                    : "Pilih Diskusi dengan mitra pada salah satu tugasmu untuk mulai chat."
                  : "Percakapan dari tugas yang sudah selesai tersedia di sini dan tetap bisa dibaca."
              }
              action={
                tab === "active" && isPartner ? (
                  <Button asChild>
                    <Link href="/partner/hasil-masuk">Buka hasil masuk</Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul
              aria-label="Percakapan Karya"
              className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--card-shadow)]"
            >
              {rooms.map((room) => (
                <li key={room.id}>
                  <ConversationRow room={room} viewer={viewer} profileId={profileId} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Tabs>
    </div>
  );

  if (embedded) return content;
  return <SoftEntrance className="flex min-w-0 flex-col gap-5">{content}</SoftEntrance>;
}

export function KaryaChatSidebar({
  viewer,
  activeAssignmentId,
  userId,
  profileId,
}: {
  viewer: KaryaChatViewer;
  activeAssignmentId: string;
  userId: string | null;
  profileId: string | undefined;
}) {
  const conversations = useConversationList(userId);
  const [tabOverride, setTabOverride] = React.useState<"active" | "history" | null>(null);

  const scoped = React.useMemo(
    () => filterKaryaConversations(conversations.data ?? [], profileId, viewer),
    [conversations.data, profileId, viewer],
  );

  const activeRoom = scoped.find((room) => room.assignmentId === activeAssignmentId);
  const tab = tabOverride ?? (activeRoom && !activeRoom.canWrite ? "history" : "active");

  const rooms = scoped.filter(({ canWrite }) => canWrite === (tab === "active"));

  return (
    <aside
      aria-label="Daftar percakapan Karya"
      className="hidden w-80 shrink-0 flex-col border-r border-border bg-card lg:flex"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Chat Karya</p>
          <p className="text-xs text-muted-foreground">
            {viewer === "partner" ? "Dengan pekerja" : "Dengan mitra"}
          </p>
        </div>
        <div
          role="group"
          aria-label="Filter daftar chat"
          className="inline-flex rounded-full border border-border bg-muted p-0.5 text-xs"
        >
          {(["active", "history"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={tab === mode}
              onClick={() => setTabOverride(mode)}
              className={cn(
                "min-h-8 rounded-full px-2.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                tab === mode
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {mode === "active" ? "Aktif" : "Riwayat"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain">
        {conversations.isLoading ? (
          <div className="p-3">
            <LoadingState label="Memuat daftar chat..." rows={3} />
          </div>
        ) : rooms.length === 0 ? (
          <p className="p-4 text-xs leading-relaxed text-muted-foreground">
            {tab === "active"
              ? "Belum ada percakapan aktif lainnya."
              : "Belum ada riwayat percakapan."}
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {rooms.map((room) => (
              <li key={room.id}>
                <ConversationRow
                  room={room}
                  viewer={viewer}
                  profileId={profileId}
                  active={room.assignmentId === activeAssignmentId}
                  compact
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
