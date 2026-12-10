"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { useIdempotencyKeys } from "@/lib/api/idempotency";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  AUDIT_PAGE_SIZE,
  QUEUE_PAGE_SIZE,
  SANCTION_PAGE_SIZE,
  type CommunityWriteFlag,
  type ModerationAuditItem,
  type ModerationDecision,
  type ModerationQueueItem,
  type ModerationQueueScope,
  type ModerationReasonCode,
  type ModerationTargetType,
  type SanctionAction,
  type SanctionItem,
} from "./constants";

type QueueBody = ModerationQueueItem[];
type SanctionBody = SanctionItem[];
type AuditBody = ModerationAuditItem[];
type DecisionBody = { actionId: string; newStatus: string };

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (
    error instanceof ApiClientError &&
    [400, 401, 403, 404, 409, 422, 429, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

function invalidateModeration(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
) {
  if (!userId) return Promise.resolve();
  return queryClient.invalidateQueries({
    queryKey: ["user", userId, "moderation"],
  });
}

export function useModerationQueue(
  userId: string | null,
  scope: ModerationQueueScope,
  status: string,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.moderationQueue(userId ?? "anonymous", scope, status),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        scope,
        status,
        limit: String(QUEUE_PAGE_SIZE),
      });
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<QueueBody>(
        `/moderation/queue?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return { items: response.data, nextCursor: response.meta?.nextCursor };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useDecideCase(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      targetType: ModerationTargetType;
      targetId: string;
      decision: ModerationDecision;
      reasonCode: ModerationReasonCode;
      note?: string;
      reportId?: string;
    }) => {
      const body = {
        targetType: payload.targetType,
        decision: payload.decision,
        reasonCode: payload.reasonCode,
        ...(payload.note ? { note: payload.note } : {}),
        ...(payload.reportId ? { reportId: payload.reportId } : {}),
      };
      const response = await apiRequest<DecisionBody>(
        `/moderation/cases/${encodeURIComponent(payload.targetId)}/decision`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify([payload.targetId, body])),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateModeration(queryClient, userId);
    },
  });
}

export function useDismissReport(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      reportId: string;
      reasonCode: ModerationReasonCode;
      note?: string;
    }) => {
      const body = {
        reasonCode: payload.reasonCode,
        ...(payload.note ? { note: payload.note } : {}),
      };
      const response = await apiRequest<{ id: string; status: string }>(
        `/moderation/reports/${encodeURIComponent(payload.reportId)}/dismiss`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(
            JSON.stringify([payload.reportId, body]),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateModeration(queryClient, userId);
    },
  });
}

export function useSanctions(
  userId: string | null,
  activeOnly: boolean,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.moderationSanctions(userId ?? "anonymous", activeOnly),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(SANCTION_PAGE_SIZE),
      });
      if (activeOnly) params.set("activeOnly", "true");
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<SanctionBody>(
        `/moderation/sanctions?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return { items: response.data, nextCursor: response.meta?.nextCursor };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useCreateSanction(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      userId: string;
      action: SanctionAction;
      reasonCode: ModerationReasonCode;
      durationHours?: number;
    }) => {
      const body = {
        userId: payload.userId,
        action: payload.action,
        reasonCode: payload.reasonCode,
        ...(payload.durationHours !== undefined
          ? { durationHours: payload.durationHours }
          : {}),
      };
      const response = await apiRequest<SanctionItem>("/moderation/sanctions", {
        method: "POST",
        body,
        idempotencyKey: keys.keyFor(JSON.stringify(body)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateModeration(queryClient, userId);
    },
  });
}

export function useRevokeSanction(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      sanctionId: string;
      reasonCode: ModerationReasonCode;
    }) => {
      const body = { reasonCode: payload.reasonCode };
      const response = await apiRequest<SanctionItem>(
        `/moderation/sanctions/${encodeURIComponent(payload.sanctionId)}/revoke`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(
            JSON.stringify([payload.sanctionId, body]),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateModeration(queryClient, userId);
    },
  });
}

export function useCommunityWriteFlag(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.moderationWriteFlag(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<CommunityWriteFlag>(
        "/moderation/feature-flags/community-write",
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useUpdateCommunityWriteFlag(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      enabled: boolean;
      reasonCode: ModerationReasonCode;
    }) => {
      const body = { enabled: payload.enabled, reasonCode: payload.reasonCode };
      const response = await apiRequest<CommunityWriteFlag>(
        "/moderation/feature-flags/community-write",
        {
          method: "PUT",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify(body)),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateModeration(queryClient, userId);
    },
  });
}

export function useAuditLogs(
  userId: string | null,
  entityType: string,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.moderationAudit(
      userId ?? "anonymous",
      entityType || "all",
    ),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(AUDIT_PAGE_SIZE),
      });
      if (entityType) params.set("entityType", entityType);
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<AuditBody>(
        `/moderation/audit-logs?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return { items: response.data, nextCursor: response.meta?.nextCursor };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

/** Copy for a rejected moderation action, mapped from the API error envelope. */
export function moderationErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 403) {
      return "Akunmu tidak punya izin untuk tindakan ini, atau kamu mencoba menindak konten sendiri.";
    }
    if (error.status === 404) {
      return "Konten atau sanksi tidak ditemukan. Mungkin sudah dihapus di tab lain.";
    }
    if (error.status === 409) {
      return "Status sudah berubah di tab lain, atau kunci idempotensi dipakai untuk isi berbeda. Muat ulang lalu coba lagi.";
    }
    if (error.status === 422) {
      return "Permintaan tidak valid untuk status ini. Periksa durasi suspend dan alasan.";
    }
    if (error.status === 429) {
      return "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan moderasi sedang tidak tersedia. Coba lagi nanti.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}
