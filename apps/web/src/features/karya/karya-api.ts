"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { components } from "@pulih/contracts";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { useIdempotencyKeys } from "@/lib/api/idempotency";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  JOB_PAGE_SIZE,
  type KaryaJob,
  type KaryaSkill,
  type UpsertUserSkillInput,
  type UserSkill,
} from "./constants";

// List endpoints unwrap `{ data, meta }`; the generic is the array itself.
type JobListBody = KaryaJob[];
type AssignmentBody = components["schemas"]["KaryaAssignmentItemDto"];
type DeleteUserSkillBody = components["schemas"]["DeleteUserSkillResultDto"];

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

export type KaryaJobSort = "NEWEST" | "OLDEST" | "PRICE_ASC" | "PRICE_DESC" | "DURATION_ASC" | "DURATION_DESC";

export interface KaryaJobFilters {
  q?: string;
  skillCode?: string;
  sort?: KaryaJobSort;
}

export function karyaFilterKey(filters: KaryaJobFilters): string {
  return `${filters.q ?? ""}:${filters.skillCode ?? "all"}:${
    filters.sort ?? "deadline"
  }`;
}

export function useKaryaSkills(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.karyaSkills(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const response = await apiRequest<KaryaSkill[]>("/karya/skills", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export function useKaryaEarnings(userId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ["user", userId, "karya", "earnings"],
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => (await apiRequest<components["schemas"]["KaryaEarningsDto"]>("/karya/earnings", {
      accessToken: await accessToken(),
    })).data,
  });
}

type KaryaLevel = components["schemas"]["KaryaLevelDto"];
const karyaLevelKey = (userId: string | null) => ["user", userId, "karya", "level"] as const;

export function useKaryaLevel(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: karyaLevelKey(userId),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => (await apiRequest<KaryaLevel>("/karya/level", {
      accessToken: await accessToken(),
    })).data,
  });
}

export function useKaryaLevelVisibility(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (showInCommunity: boolean) => (await apiRequest<KaryaLevel>("/karya/level/visibility", {
      method: "PUT",
      accessToken: await accessToken(),
      body: { showInCommunity },
    })).data,
    onSuccess: async (level) => {
      queryClient.setQueryData(karyaLevelKey(userId), level);
      await queryClient.invalidateQueries({
        predicate: ({ queryKey }) => queryKey[0] === "community" || queryKey.includes("community"),
      });
    },
  });
}

export function useMyKaryaSkills(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.karyaMySkills(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<UserSkill[]>("/karya/my-skills", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export async function invalidateSkillConsumers(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
) {
  if (!userId) return;
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: queryKeys.karyaMySkills(userId),
    }),
    queryClient.invalidateQueries({
      queryKey: ["user", userId, "karya", "jobs"],
    }),
    queryClient.invalidateQueries({
      queryKey: ["user", userId, "karya", "job"],
    }),
  ]);
}

export function useUpsertMyKaryaSkill(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      skillCode: string;
      input: UpsertUserSkillInput;
    }) => {
      const response = await apiRequest<UserSkill>(
        `/karya/my-skills/${encodeURIComponent(payload.skillCode)}`,
        {
          method: "PUT",
          body: payload.input,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateSkillConsumers(queryClient, userId);
    },
  });
}

export function useDeleteMyKaryaSkill(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (skillCode: string) => {
      const response = await apiRequest<DeleteUserSkillBody>(
        `/karya/my-skills/${encodeURIComponent(skillCode)}`,
        {
          method: "DELETE",
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateSkillConsumers(queryClient, userId);
    },
  });
}

export function useKaryaJobs(
  userId: string | null,
  filters: KaryaJobFilters,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.karyaJobs(userId ?? "anonymous", karyaFilterKey(filters)),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(JOB_PAGE_SIZE) });
      if (filters.q) params.set("q", filters.q);
      if (filters.skillCode) params.set("skillCode", filters.skillCode);
      if (filters.sort) params.set("sort", filters.sort);
      if (pageParam) params.set("cursor", pageParam);

      const response = await apiRequest<JobListBody>(
        `/karya/jobs?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return {
        items: response.data,
        nextCursor: response.meta?.nextCursor,
      };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useKaryaJob(
  userId: string | null,
  jobId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.karyaJob(userId ?? "anonymous", jobId),
    enabled: Boolean(userId) && Boolean(jobId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<KaryaJob>(
        `/karya/jobs/${encodeURIComponent(jobId)}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

/**
 * `POST /karya/jobs/:id/claim` with a held `Idempotency-Key`, so a retry after a
 * network error cannot mint a second assignment (AGENTS 7.5). On success the
 * list and this job are invalidated because the quota changed.
 */
export function useClaimJob(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: { jobId: string }) => {
      const response = await apiRequest<AssignmentBody>(
        `/karya/jobs/${encodeURIComponent(payload.jobId)}/claim`,
        {
          method: "POST",
          idempotencyKey: keys.keyFor(payload.jobId),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (_assignment, variables) => {
      keys.reset();
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["user", userId, "karya", "jobs"],
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.karyaJob(userId, variables.jobId),
        }),
      ]);
    },
  });
}

/** Copy for a rejected job read or claim, mapped from the API error envelope. */
export function karyaErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === "SLOT_UNAVAILABLE") {
      return "Kuota pekerjaan ini sudah penuh atau sudah tidak tersedia. Muat ulang untuk melihat pekerjaan lain.";
    }
    if (error.code === "KARYA_LEVEL_REQUIRED") {
      return "Tingkat Karyamu belum memenuhi syarat pekerjaan ini.";
    }
    if (error.status === 403) {
      return "Kamu tidak bisa mengambil pekerjaan milik mitra yang juga terhubung dengan akunmu.";
    }
    if (error.status === 404) {
      return "Pekerjaan tidak ditemukan atau sudah tidak tayang.";
    }
    if (error.status === 409) {
      return "Ada perubahan pada pekerjaan ini. Muat ulang lalu coba lagi.";
    }
    if (error.status === 429) {
      return "Kamu terlalu sering mencoba. Tunggu beberapa menit lalu coba lagi.";
    }
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 503) {
      return "Layanan Karya sedang tidak tersedia. Coba lagi sebentar.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}

/**
 * Copy for a rejected skill read or write. Kept separate from
 * `karyaErrorMessage` because the same 404/409/422 statuses mean something
 * else here: unknown skill, skill already verified, level out of range.
 */
export function karyaSkillErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 404) {
      return "Keterampilan ini tidak dikenal atau sudah tidak aktif. Muat ulang daftarnya.";
    }
    if (error.status === 409) {
      return "Keterampilan ini sudah terverifikasi dari pekerjaan atau admin, jadi tidak bisa diubah manual.";
    }
    if (error.status === 422) {
      return "Level pengakuan awal hanya 1 atau 2. Level lebih tinggi terbuka otomatis dari pekerjaan terverifikasi.";
    }
    if (error.status === 429) {
      return "Kamu terlalu sering mencoba. Tunggu beberapa menit lalu coba lagi.";
    }
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 503) {
      return "Layanan Karya sedang tidak tersedia. Coba lagi sebentar.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}
