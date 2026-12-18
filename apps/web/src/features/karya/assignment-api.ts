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
import type {
  KaryaAssignment,
  KaryaAssignmentStatus,
  KaryaDispute,
} from "./constants";
import { invalidateSkillConsumers } from "./karya-api";

type AssignmentListBody = KaryaAssignment[];

export const ASSIGNMENT_PAGE_SIZE = 20;

export type AssignmentRoleView = "WORKER" | "PARTNER";
export type AssignmentStage = "ACTIVE" | "REVIEW" | "COMPLETE";

export interface AssignmentFilters {
  roleView: AssignmentRoleView;
  status?: KaryaAssignmentStatus;
  stage?: AssignmentStage;
  jobId?: string;
}

export interface CreateSubmissionInput {
  assignmentId: string;
  textBody?: string;
  files?: Array<{ objectKey: string; mime: string; sizeBytes: number }>;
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

export function assignmentFilterKey(filters: AssignmentFilters): string {
  return `${filters.roleView}:${filters.status ?? "all"}:${filters.jobId ?? "all"}${filters.stage ? `:${filters.stage}` : ""}`;
}

function invalidateAssignments(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
  assignmentId?: string,
) {
  if (!userId) return Promise.resolve();
  const jobs: Array<Promise<unknown>> = [
    queryClient.invalidateQueries({
      queryKey: ["user", userId, "karya", "assignments"],
    }),
  ];
  if (assignmentId) {
    jobs.push(
      queryClient.invalidateQueries({
        queryKey: queryKeys.karyaAssignment(userId, assignmentId),
      }),
    );
  }
  return Promise.all(jobs);
}

export function useKaryaAssignments(
  userId: string | null,
  filters: AssignmentFilters,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.karyaAssignments(
      userId ?? "anonymous",
      assignmentFilterKey(filters),
    ),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        roleView: filters.roleView,
        limit: String(ASSIGNMENT_PAGE_SIZE),
      });
      if (filters.status) params.set("status", filters.status);
      if (filters.stage) params.set("stage", filters.stage);
      if (filters.jobId) params.set("jobId", filters.jobId);
      if (pageParam) params.set("cursor", pageParam);

      const response = await apiRequest<AssignmentListBody>(
        `/karya/assignments?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return { items: response.data, nextCursor: response.meta?.nextCursor };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useKaryaAssignment(
  userId: string | null,
  assignmentId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.karyaAssignment(userId ?? "anonymous", assignmentId),
    enabled: Boolean(userId) && Boolean(assignmentId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<KaryaAssignment>(
        `/karya/assignments/${encodeURIComponent(assignmentId)}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useStartAssignment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (assignmentId: string) => {
      const response = await apiRequest<KaryaAssignment>(
        `/karya/assignments/${encodeURIComponent(assignmentId)}/start`,
        {
          method: "POST",
          idempotencyKey: keys.keyFor(assignmentId),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (_data, assignmentId) => {
      keys.reset();
      await invalidateAssignments(queryClient, userId, assignmentId);
    },
  });
}

export function useCreateSubmission(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: CreateSubmissionInput) => {
      const response = await apiRequest<KaryaAssignment>(
        `/karya/assignments/${encodeURIComponent(input.assignmentId)}/submissions`,
        {
          method: "POST",
          body: { textBody: input.textBody, files: input.files ?? [] },
          idempotencyKey: keys.keyFor(
            JSON.stringify({
              assignmentId: input.assignmentId,
              textBody: input.textBody ?? "",
              files: input.files ?? [],
            }),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (_data, input) => {
      keys.reset();
      await invalidateAssignments(queryClient, userId, input.assignmentId);
    },
  });
}

export function useOpenDispute(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: { assignmentId: string; reason: string }) => {
      const response = await apiRequest<KaryaDispute>(
        `/karya/assignments/${encodeURIComponent(input.assignmentId)}/disputes`,
        {
          method: "POST",
          body: { reason: input.reason },
          idempotencyKey: keys.keyFor(
            JSON.stringify([input.assignmentId, input.reason]),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (_data, input) => {
      keys.reset();
      await invalidateAssignments(queryClient, userId, input.assignmentId);
    },
  });
}

export function useConfirmPayment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (assignmentId: string) => {
      const response = await apiRequest<KaryaAssignment>(
        `/karya/assignments/${encodeURIComponent(assignmentId)}/confirm-payment`,
        {
          method: "POST",
          idempotencyKey: keys.keyFor(assignmentId),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (_data, assignmentId) => {
      keys.reset();
      await invalidateAssignments(queryClient, userId, assignmentId);
      // A confirmed payment can promote skills to VERIFIED_WORK, so the skill
      // panel and every job match summary must be refetched (`D-036`).
      await invalidateSkillConsumers(queryClient, userId);
      await queryClient.invalidateQueries({ queryKey: ["user", userId, "karya", "earnings"] });
    },
  });
}

/** Copy for a rejected assignment action, mapped from the API error envelope. */
export function assignmentErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 403) {
      return "Aksi ini bukan untuk akunmu pada pekerjaan tersebut.";
    }
    if (error.status === 404) {
      return "Pekerjaan ini tidak ditemukan atau bukan milikmu.";
    }
    if (error.status === 409) {
      return "Status pekerjaan sudah berubah. Muat ulang lalu coba lagi.";
    }
    if (error.status === 422) {
      return "Data belum memenuhi ketentuan. Periksa teks, berkas, atau tenggatnya.";
    }
    if (error.status === 429) {
      return "Kamu terlalu sering mencoba. Tunggu beberapa menit lalu coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan Karya atau penyimpanan berkas sedang tidak tersedia. Coba lagi sebentar.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}
