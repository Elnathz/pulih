"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { components } from "@pulih/contracts";
import { ApiClientError, apiRequest } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type ConversationItem = components["schemas"]["ConversationItemDto"];
export type ConversationParticipant =
  components["schemas"]["ConversationParticipantDto"];
export type MessageItem = components["schemas"]["MessageItemDto"];
export type MessageListMeta = components["schemas"]["MessageListMetaDto"];
export type ReadReceipt = components["schemas"]["ReadReceiptDto"];

export const MESSAGE_MAX_LENGTH = 1000;
export const MESSAGE_PAGE_LIMIT = 30;
export const MESSAGE_POLL_INTERVAL_MS = 10_000;

const RAW_HTML_PATTERN = /[<>]/;

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

export function shouldRetryMessagingQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (
    error instanceof ApiClientError &&
    [400, 401, 403, 404, 409, 422, 429, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

/**
 * Mirrors backend `sanitizeMessageText` (`messaging-rules.ts`) so invalid
 * length or raw HTML angle brackets are caught before hitting the API.
 */
export function validateMessageDraft(raw: string): string | null {
  const cleaned = raw.normalize("NFKC").trim();
  if (cleaned.length === 0) {
    return "Tulis pesan terlebih dahulu sebelum mengirim.";
  }
  if (cleaned.length > MESSAGE_MAX_LENGTH) {
    return "Pesan maksimal 1.000 karakter.";
  }
  if (RAW_HTML_PATTERN.test(cleaned)) {
    return "Pesan tidak boleh mengandung karakter < atau >.";
  }
  return null;
}

export function messagingErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 401) {
      return "Sesimu sudah berakhir. Masuk lagi untuk melanjutkan diskusi.";
    }
    if (error.status === 403) {
      return "Kamu tidak memiliki akses ke diskusi tugas ini.";
    }
    if (error.status === 404) {
      return "Diskusi untuk tugas ini tidak ditemukan atau bukan milik akunmu.";
    }
    if (error.status === 409) {
      return "Diskusi ini sudah berstatus hanya-baca karena tugas selesai atau ditutup.";
    }
    if (error.status === 422) {
      return "Pesan tidak memenuhi ketentuan. Gunakan 1–1.000 karakter tanpa tanda < atau >.";
    }
    if (error.status === 429) {
      const wait = error.retryAfterSeconds;
      return wait
        ? `Terlalu banyak pesan dikirim. Tunggu ${wait} detik lalu coba lagi.`
        : "Terlalu banyak pesan dikirim. Tunggu sebentar lalu coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan diskusi sedang tidak tersedia. Coba lagi sebentar.";
    }
    return "Permintaan diskusi gagal diproses. Coba lagi sebentar.";
  }
  return safeErrorMessage(error);
}

export function useConversationList(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.conversationList(userId ?? "anonymous"),
    enabled: Boolean(userId),
    retry: shouldRetryMessagingQuery,
    staleTime: 0,
    queryFn: async () => {
      const response = await apiRequest<ConversationItem[]>("/conversations", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

/**
 * Opens or loads the scoped assignment conversation (`POST /conversations/for-assignment/:assignmentId`).
 * The endpoint is idempotent and returns HTTP 200.
 */
export function useAssignmentConversation(
  userId: string | null,
  assignmentId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.assignmentConversation(
      userId ?? "anonymous",
      assignmentId,
    ),
    enabled: Boolean(userId) && Boolean(assignmentId) && enabled,
    retry: shouldRetryMessagingQuery,
    queryFn: async () => {
      const response = await apiRequest<ConversationItem>(
        `/conversations/for-assignment/${encodeURIComponent(assignmentId)}`,
        {
          method: "POST",
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
  });
}

export interface MessagesPageResult {
  items: MessageItem[];
  meta: MessageListMeta;
}

export async function fetchConversationMessagesPage(
  conversationId: string,
  options: {
    limit?: number;
    cursor?: string;
    before?: string;
  } = {},
): Promise<MessagesPageResult> {
  const params = new URLSearchParams({
    limit: String(options.limit ?? MESSAGE_PAGE_LIMIT),
  });
  if (options.cursor) params.set("cursor", options.cursor);
  if (options.before) params.set("before", options.before);

  const response = await apiRequest<MessageItem[]>(
    `/conversations/${encodeURIComponent(conversationId)}/messages?${params.toString()}`,
    { accessToken: await accessToken() },
  );
  const meta = ((response as { meta?: MessageListMeta }).meta ?? {
    hasMore: false,
  }) as MessageListMeta;
  return {
    items: response.data,
    meta,
  };
}

export function useConversationInitialMessages(
  userId: string | null,
  conversationId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.conversationMessages(
      userId ?? "anonymous",
      conversationId ?? "none",
    ),
    enabled: Boolean(userId) && Boolean(conversationId) && enabled,
    retry: shouldRetryMessagingQuery,
    queryFn: async () => {
      if (!conversationId) {
        return { items: [], meta: { hasMore: false } } satisfies MessagesPageResult;
      }
      return fetchConversationMessagesPage(conversationId, {
        limit: MESSAGE_PAGE_LIMIT,
      });
    },
  });
}

export function useSendConversationMessage(
  userId: string | null,
  assignmentId: string,
  conversationId: string | null,
  onSent?: (message: MessageItem) => void,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ text, clientMessageId, photo }: OutgoingMessage) => {
      if (!conversationId) {
        throw new Error("Percakapan belum siap.");
      }
      const path = `/conversations/${encodeURIComponent(conversationId)}/messages`;
      if (photo) {
        const form = new FormData();
        form.set("file", photo);
        form.set("clientMessageId", clientMessageId);
        if (text.trim()) form.set("text", text);
        return (await apiRequest<MessageItem>(`${path}/photo`, {
          method: "POST", body: form, accessToken: await accessToken(),
        })).data;
      }
      const response = await apiRequest<MessageItem>(
        path,
        {
          method: "POST",
          body: {
            clientMessageId,
            text,
          },
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (sent) => {
      onSent?.(sent);
      if (!userId) return;
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversationList(userId) });
    },
    onError: async (error) => {
      if (error instanceof ApiClientError && error.status === 409 && userId) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.assignmentConversation(userId, assignmentId),
        });
      }
    },
  });
}

export interface OutgoingMessage {
  clientMessageId: string;
  text: string;
  photo?: File;
}

function messagePath(conversationId: string, messageId: string) {
  return `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`;
}

export async function fetchConversationMessage(conversationId: string, messageId: string) {
  return (await apiRequest<MessageItem>(messagePath(conversationId, messageId), {
    accessToken: await accessToken(),
  })).data;
}

export function useChangeConversationMessage(conversationId: string) {
  return useMutation({
    mutationFn: async ({ id, text }: { id: string; text?: string }) =>
      (await apiRequest<MessageItem>(messagePath(conversationId, id), {
        method: text === undefined ? "DELETE" : "PATCH",
        body: text === undefined ? undefined : { text },
        accessToken: await accessToken(),
      })).data,
  });
}

export async function fetchMessagePhoto(conversationId: string, messageId: string) {
  return (await apiRequest<{ url: string; expiresIn: number }>(`${messagePath(conversationId, messageId)}/photo`, {
    accessToken: await accessToken(),
  })).data;
}

export function useMarkConversationRead(
  userId: string | null,
  assignmentId: string,
  conversationId: string | null,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (lastReadMessageId: string) => {
      if (!conversationId) {
        throw new Error("Percakapan belum siap.");
      }
      const response = await apiRequest<ReadReceipt>(
        `/conversations/${encodeURIComponent(conversationId)}/read`,
        {
          method: "POST",
          body: { lastReadMessageId },
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.notificationsScope(userId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.assignmentConversation(userId, assignmentId),
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.conversationList(userId) }),
      ]);
    },
  });
}
