"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/use-session";
import { formatDateTimeId } from "@/lib/format";
import { safeNotificationHref, type NotificationItem } from "./constants";
import {
  notificationsErrorMessage,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "./notifications-api";

/**
 * Neutral in-app inbox (`WBS 5.5`, PRD F13 support surface).
 *
 * The copy comes straight from the API templates, which never carry message
 * content, amounts, job titles, or clinical wording. Read state is the only
 * thing this screen changes; nothing here is deletable, because the runtime
 * role has no `DELETE` grant on `notifications`.
 */
export function NotificationList() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const query = useNotifications(userId, unreadOnly);
  const markRead = useMarkNotificationRead(userId);
  const markAllRead = useMarkAllNotificationsRead(userId);

  const items = React.useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  const unreadCount = query.data?.pages[0]?.unreadCount ?? 0;

  if (session.loading) {
    return <LoadingState label="Menyiapkan notifikasi..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu untuk membuka notifikasi."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Notifikasi
          </h1>
          {unreadCount > 0 ? (
            <Badge variant="secondary">{unreadCount} belum dibaca</Badge>
          ) : null}
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Pembaruan status tugas Karya, jadwal, dan laporan. Isinya sengaja
          singkat dan netral: tanpa isi pesan, nominal, atau rincian pribadi.
          Notifikasi tidak bisa dihapus, hanya ditandai sudah dibaca.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={unreadOnly ? "default" : "outline"}
          className="min-h-11"
          aria-pressed={unreadOnly}
          onClick={() => setUnreadOnly((value) => !value)}
        >
          Hanya belum dibaca
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-11 gap-2"
          disabled={markAllRead.isPending || unreadCount === 0}
          onClick={() =>
            markAllRead.mutate(undefined, {
              onSuccess: (result) =>
                setNotice(
                  result.markedCount > 0
                    ? `${result.markedCount} notifikasi ditandai sudah dibaca.`
                    : "Tidak ada notifikasi yang perlu ditandai.",
                ),
            })
          }
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          {markAllRead.isPending ? "Menandai..." : "Tandai semua dibaca"}
        </Button>
      </div>

      {markAllRead.isError ? (
        <p className="text-sm text-destructive" role="alert">
          {notificationsErrorMessage(markAllRead.error)}
        </p>
      ) : null}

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

      {markRead.isError ? (
        <p className="text-sm text-destructive" role="alert">
          {notificationsErrorMessage(markRead.error)}
        </p>
      ) : null}

      {query.isLoading ? (
        <LoadingState label="Memuat notifikasi..." rows={4} />
      ) : query.isError ? (
        <ErrorState
          title="Notifikasi gagal dimuat"
          description={notificationsErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" aria-hidden="true" />}
          title={
            unreadOnly ? "Tidak ada notifikasi baru" : "Belum ada notifikasi"
          }
          description={
            unreadOnly
              ? "Semua notifikasi sudah kamu tandai dibaca. Matikan saringan untuk melihat riwayatnya."
              : "Pembaruan status tugas Karya, jadwal, dan laporan akan muncul di sini. Tidak ada notifikasi promosi atau pengingat yang menekan."
          }
          action={
            unreadOnly ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setUnreadOnly(false)}
              >
                Lihat semua
              </Button>
            ) : (
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/karya/saya">Buka Tugas Saya</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <ul className="flex list-none flex-col gap-3">
            {items.map((item) => (
              <li key={item.id} className="min-w-0">
                <NotificationCard
                  item={item}
                  busy={markRead.isPending && markRead.variables === item.id}
                  onMarkRead={() => markRead.mutate(item.id)}
                />
              </li>
            ))}
          </ul>

          {query.hasNextPage ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-fit"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage
                ? "Memuat lagi..."
                : "Muat notifikasi lain"}
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}

function NotificationCard({
  item,
  busy,
  onMarkRead,
}: {
  item: NotificationItem;
  busy: boolean;
  onMarkRead: () => void;
}) {
  const href = safeNotificationHref(item.actionHref);
  const unread = item.readAt === null;

  return (
    <article
      className={
        unread
          ? "flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:p-5"
          : "flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-muted p-4 sm:p-5"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-base font-semibold text-foreground">
          {item.title}
        </h2>
        {unread ? <Badge variant="secondary">Belum dibaca</Badge> : null}
      </div>

      <p className="break-words text-sm text-muted-foreground">{item.body}</p>

      <p className="text-xs text-muted-foreground">
        {formatDateTimeId(item.createdAt)}
      </p>

      <div className="mt-1 flex flex-wrap gap-2">
        {href ? (
          <Button asChild variant="outline" className="min-h-11">
            <Link href={href}>Buka</Link>
          </Button>
        ) : null}
        {unread ? (
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            disabled={busy}
            onClick={onMarkRead}
          >
            {busy ? "Menandai..." : "Tandai dibaca"}
          </Button>
        ) : null}
      </div>
    </article>
  );
}
