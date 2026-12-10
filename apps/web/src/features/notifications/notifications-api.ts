"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  NOTIFICATION_PAGE_SIZE,
  type NotificationItem,
  type NotificationListMeta,
  type NotificationReadAll,
} from "./constants";

type NotificationListBody = NotificationItem[];

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

/**
 * A rejected inbox request is not worth retrying: `401` means the session died
 * and `503` means the database is unavailable, so a second try only doubles the
 * wait before the user sees the retry button.
 */
export function shouldRetryNotificationsQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (
    error instanceof ApiClientError &&
    [400, 401, 403, 404, 422, 429, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

function invalidateNotifications(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
) {
  if (!userId) return Promise.resolve();
  // Invalidate the scope, not one bucket: `queryKeys.notifications(userId)`
  // defaults to `"all"`, and TanStack matches query keys by prefix, so an
  // `"all"`-only key would leave the `"unread"` list stale after a mark-read.
  return queryClient.invalidateQueries({
    queryKey: queryKeys.notificationsScope(userId),
  });
}

export function useNotifications(userId: string | null, unreadOnly = false) {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications(userId ?? "anonymous", unreadOnly),
    enabled: Boolean(userId),
    retry: shouldRetryNotificationsQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(NOTIFICATION_PAGE_SIZE),
      });
      if (unreadOnly) params.set("unreadOnly", "true");
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<NotificationListBody>(
        `/notifications?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      // The shared `ApiMeta` only declares `nextCursor`, so read the wider
      // notification meta through the generated DTO instead of guessing.
      const meta = (response as { meta?: NotificationListMeta }).meta;
      return {
        items: response.data,
        nextCursor: meta?.nextCursor,
        // `unreadCount` covers the whole inbox, not this page, so any page is
        // as good as the first one to report it.
        unreadCount: meta?.unreadCount ?? 0,
      };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useMarkNotificationRead(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await apiRequest<NotificationItem>(
        `/notifications/${encodeURIComponent(notificationId)}/read`,
        { method: "POST", accessToken: await accessToken() },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateNotifications(queryClient, userId);
    },
  });
}

export function useMarkAllNotificationsRead(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const response = await apiRequest<NotificationReadAll>(
        "/notifications/read-all",
        { method: "POST", accessToken: await accessToken() },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateNotifications(queryClient, userId);
    },
  });
}

/**
 * Copy for a failed inbox call. `404` on a single row means it belongs to
 * someone else (the API deliberately hides existence), so the wording stays
 * neutral instead of confirming another account's notification.
 */
export function notificationsErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error, { resourceKind: "notification" });
    }
    if (error.status === 401) {
      return "Sesimu sudah berakhir. Masuk lagi untuk membuka notifikasi.";
    }
    if (error.status === 404) {
      return "Pemberitahuan yang dipilih sudah tidak ada atau tidak dapat diakses dari akun ini. Kembali ke daftar notifikasi untuk melihat pembaruan lain.";
    }
    if (error.status === 429) {
      const wait = error.retryAfterSeconds;
      return wait
        ? `Permintaan dikirim terlalu cepat. Tunggu sekitar ${wait} detik, lalu tekan Coba lagi.`
        : "Permintaan dikirim terlalu cepat. Tunggu beberapa saat, lalu tekan Coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan notifikasi sedang tidak tersedia. Coba lagi nanti.";
    }
    return safeErrorMessage(error, { resourceKind: "notification" });
  }
  return safeErrorMessage(error, { resourceKind: "notification" });
}
