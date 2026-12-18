"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@pulih/contracts";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { useIdempotencyKeys } from "@/lib/api/idempotency";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { uploadKaryaImage } from "../karya-image";
import type {
  CreatePartnerJobInput,
  KaryaAssignment,
  KaryaJob,
  KaryaJobStatus,
  KaryaReasonCode,
  KaryaReviewDecision,
  PartnerProfile,
  UpdatePartnerJobInput,
} from "../constants";

type ApplyPartnerInput = components["schemas"]["ApplyPartnerProfileDto"];

interface PartnerJobPageCursor {
  cursor: string;
  filterOnClient: boolean;
}

type PartnerSummary = components["schemas"]["PartnerDashboardSummaryDto"];

export function usePartnerSummary(userId: string | null) {
  return useQuery({
    queryKey: ["user", userId, "partner", "summary"],
    enabled: Boolean(userId),
    retry: shouldRetryQuery,
    queryFn: async ({ signal }) => {
      const { data } = await apiRequest<PartnerSummary>("/partner/summary", {
        accessToken: await accessToken(),
        signal,
      });
      return data;
    },
  });
}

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
    mutationFn: async ({ logo, ...input }: ApplyPartnerInput & { logo?: File }) => {
      const payload = logo ? { ...input, logoObjectKey: await uploadKaryaImage(logo, "PARTNER_LOGO", userId) } : input;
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

export function usePartnerJobs(
  userId: string | null,
  enabled = true,
  status?: KaryaJobStatus,
) {
  return useInfiniteQuery({
    queryKey: [...queryKeys.partnerJobs(userId ?? "anonymous"), status ?? "all"],
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as PartnerJobPageCursor | undefined,
    queryFn: async ({ pageParam, signal }) => {
      let cursor = pageParam?.cursor;
      let filterOnClient = pageParam?.filterOnClient ?? false;
      const token = await accessToken();
      // The previous API accepts cursor but rejects status as an unknown field.
      for (;;) {
        const filters = new URLSearchParams();
        if (cursor) filters.set("cursor", cursor);
        if (status && !filterOnClient) filters.set("status", status);
        const path = filters.size ? `/partner/jobs?${filters}` : "/partner/jobs";
        try {
          const { data, meta } = await apiRequest<KaryaJob[]>(path, { accessToken: token, signal });
          const items = filterOnClient ? data.filter((job) => job.status === status) : data;
          const nextCursor = meta?.nextCursor;
          if (items.length || !nextCursor || !filterOnClient || nextCursor === cursor) {
            return { items, nextCursor: nextCursor === cursor ? undefined : nextCursor, filterOnClient };
          }
          cursor = nextCursor;
        } catch (error) {
          if (!status || filterOnClient || !(error instanceof ApiClientError) || error.status !== 400 ||
              !error.fields?.some(({ field }) => field === "_form")) throw error;
          filterOnClient = true;
        }
      }
    },
    getNextPageParam: (last) => last.nextCursor ? { cursor: last.nextCursor, filterOnClient: last.filterOnClient } : undefined,
  });
}

export function useCreatePartnerJob(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async ({ cover, ...input }: CreatePartnerJobInput & { cover?: File }) => {
      const payload = cover ? { ...input, coverObjectKey: await uploadKaryaImage(cover, "JOB_COVER", userId) } : input;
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
    mutationFn: async ({ cover, ...input }: UpdatePartnerJobInput & { cover?: File }) => {
      const payload = cover ? { ...input, coverObjectKey: await uploadKaryaImage(cover, "JOB_COVER", userId) } : input;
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
      await queryClient.invalidateQueries({ queryKey: ["user", userId, "karya-image"] });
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

/**
 * Partner reviews the latest submission (`POST /karya/submissions/:id/review`).
 * `REVISE`/`REJECT` need a reason; the API enforces it and returns `422`.
 */
export function useReviewSubmission(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: {
      submissionId: string;
      assignmentId: string;
      decision: KaryaReviewDecision;
      reason?: string;
    }) => {
      const response = await apiRequest<KaryaAssignment>(
        `/karya/submissions/${encodeURIComponent(input.submissionId)}/review`,
        {
          method: "POST",
          body: { decision: input.decision, reason: input.reason },
          idempotencyKey: keys.keyFor(
            JSON.stringify([input.submissionId, input.decision, input.reason ?? ""]),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      if (!userId) return;
      await Promise.all([
        invalidatePartner(queryClient, userId),
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "karya", "assignments"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "karya", "assignment"],
        }),
      ]);
    },
  });
}

/**
 * Partner sends payment proof (`POST /karya/assignments/:id/payment-proof`).
 * `amountIdr` must equal `rewardSnapshot`; the form locks it read-only.
 */
export function useSubmitPaymentProof(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: {
      assignmentId: string;
      proofObjectKey: string;
      amountIdr: string;
    }) => {
      const response = await apiRequest<KaryaAssignment>(
        `/karya/assignments/${encodeURIComponent(input.assignmentId)}/payment-proof`,
        {
          method: "POST",
          body: {
            proofObjectKey: input.proofObjectKey,
            amountIdr: input.amountIdr,
          },
          idempotencyKey: keys.keyFor(
            JSON.stringify([
              input.assignmentId,
              input.proofObjectKey,
              input.amountIdr,
            ]),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "karya", "assignments"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "karya", "assignment"],
        }),
      ]);
    },
  });
}

/** Copy for a rejected partner action, mapped from the API error envelope. */
export function partnerErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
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
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}

export function useUpdatePartnerLogo(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const logoObjectKey = await uploadKaryaImage(file, "PARTNER_LOGO", userId);
      const response = await apiRequest<PartnerProfile>("/partner/profile/logo", {
        method: "PATCH",
        body: { logoObjectKey },
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["user", userId, "karya-image", "/partner/profile/logo"] });
      await invalidatePartner(queryClient, userId);
    },
  });
}
