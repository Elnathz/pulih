"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@pulih/contracts";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { useIdempotencyKeys } from "@/lib/api/idempotency";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  CreatePartnerJobInput,
  KaryaJob,
  KaryaReasonCode,
  PartnerProfile,
  UpdatePartnerJobInput,
} from "../constants";

type ApplyPartnerInput = components["schemas"]["ApplyPartnerProfileDto"];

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

function invalidatePartner(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
) {
  if (!userId) return Promise.resolve();
  return queryClient.invalidateQueries({
    queryKey: ["user", userId, "partner"],
  });
}

/**
 * `GET /partner/profile` returns `404` when the account has not applied yet,
 * so callers treat "not found" as "belum jadi mitra" instead of an error.
 */
export function usePartnerProfile(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.partnerProfile(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      try {
        const response = await apiRequest<PartnerProfile>("/partner/profile", {
          accessToken: await accessToken(),
        });
        return response.data;
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) return null;
        throw error;
      }
    },
  });
}

export function useApplyPartner(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: ApplyPartnerInput) => {
      const response = await apiRequest<PartnerProfile>("/partner/profile", {
        method: "POST",
        body: payload,
        idempotencyKey: keys.keyFor(JSON.stringify(payload)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidatePartner(queryClient, userId);
    },
  });
}

export function usePartnerJobs(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.partnerJobs(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<KaryaJob[]>("/partner/jobs", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export function useCreatePartnerJob(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: CreatePartnerJobInput) => {
      const response = await apiRequest<KaryaJob>("/partner/jobs", {
        method: "POST",
        body: payload,
        idempotencyKey: keys.keyFor(JSON.stringify(payload)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidatePartner(queryClient, userId);
    },
  });
}

/** `PATCH` needs the current `revision`; a stale one is a `409` (optimistic lock). */
export function useUpdatePartnerJob(userId: string | null, jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdatePartnerJobInput) => {
      const response = await apiRequest<KaryaJob>(
        `/partner/jobs/${encodeURIComponent(jobId)}`,
        {
          method: "PATCH",
          body: payload,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidatePartner(queryClient, userId);
    },
  });
}

export function useSubmitPartnerJobReview(userId: string | null, jobId: string) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async () => {
      const response = await apiRequest<KaryaJob>(
        `/partner/jobs/${encodeURIComponent(jobId)}/submit-review`,
        {
          method: "POST",
          idempotencyKey: keys.keyFor(jobId),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidatePartner(queryClient, userId);
    },
  });
}

export function useClosePartnerJob(userId: string | null, jobId: string) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: { reasonCode: KaryaReasonCode }) => {
      const response = await apiRequest<KaryaJob>(
        `/partner/jobs/${encodeURIComponent(jobId)}/close`,
        {
          method: "POST",
          body: payload,
          idempotencyKey: keys.keyFor(JSON.stringify([jobId, payload])),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidatePartner(queryClient, userId);
    },
  });
}

/** Copy for a rejected partner action, mapped from the API error envelope. */
export function partnerErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 403) {
      return "Akunmu belum terverifikasi sebagai mitra, jadi aksi ini belum bisa dilakukan.";
    }
    if (error.status === 409) {
      return "Data pekerjaan sudah berubah atau statusnya tidak lagi bisa disunting. Muat ulang lalu coba lagi.";
    }
    if (error.status === 422) {
      return "Isi pekerjaan belum memenuhi ketentuan. Periksa kembali tenggat, tarif, dan teksnya.";
    }
    if (error.status === 429) {
      return "Kamu terlalu sering mencoba. Tunggu beberapa menit lalu coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan Karya sedang tidak tersedia. Coba lagi sebentar.";
    }
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Terjadi kendala saat menghubungi server.";
}
