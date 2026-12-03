"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  CheckinEntry,
  CheckinSaveResponse,
  PutCheckinPayload,
  RecoverySummary,
} from "./constants";

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

function shouldRetryRecoveryQuery(failureCount: number, error: unknown): boolean {
  if (
    error instanceof ApiClientError &&
    [400, 401, 403, 404, 409, 422, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

export function useRecoverySummary(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.recoverySummary(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryRecoveryQuery,
    queryFn: async () => {
      const response = await apiRequest<RecoverySummary>("/recovery/summary", {
        isPublic: false,
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export function useRecoveryCheckins(
  userId: string | null,
  from: string | null,
  to: string | null,
  enabled = true,
) {
  const rangeKey = from && to ? `${from}:${to}` : "unset";
  return useQuery({
    queryKey: queryKeys.checkins(userId ?? "anonymous", rangeKey),
    enabled: Boolean(userId && from && to) && enabled,
    retry: shouldRetryRecoveryQuery,
    queryFn: async () => {
      const params = new URLSearchParams({
        from: from ?? "",
        to: to ?? "",
      });
      const response = await apiRequest<CheckinEntry[]>(
        `/recovery/checkins?${params.toString()}`,
        {
          isPublic: false,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
  });
}

export interface SaveCheckinVars {
  localDate: string;
  payload: PutCheckinPayload;
  idempotencyKey: string;
}

/**
 * `PUT /recovery/checkins/:localDate` (`Idempotency-Key` UUID).
 * Always invalidates summary and all checkin windows on success OR 409 conflict
 * so the UI refreshes the authoritative revision before retry.
 */
export function useSaveCheckinMutation(userId: string | null) {
  const queryClient = useQueryClient();

  const invalidateRecovery = async () => {
    if (!userId) return;
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.recoverySummary(userId),
      }),
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "checkins"],
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard(userId),
      }),
    ]);
  };

  return useMutation({
    mutationFn: async ({ localDate, payload, idempotencyKey }: SaveCheckinVars) => {
      const response = await apiRequest<CheckinSaveResponse>(
        `/recovery/checkins/${encodeURIComponent(localDate)}`,
        {
          method: "PUT",
          body: payload,
          idempotencyKey,
          accessToken: await accessToken(),
          isPublic: false,
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateRecovery();
    },
    onError: async (error) => {
      if (error instanceof ApiClientError && error.status === 409) {
        await invalidateRecovery();
      }
    },
  });
}
