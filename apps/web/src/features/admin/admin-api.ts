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
  ADMIN_PAGE_SIZE,
  type AdminDispute,
  type AdminJobDecision,
  type ArticleCategory,
  type ArticleKind,
  type ArticleSource,
  type ArticleStatus,
  type DisputeTargetStatus,
  type EditorialArticle,
  type EditorialArticleDetail,
  type KaryaJob,
  type KaryaReasonCode,
  type PartnerDecision,
  type PartnerProfile,
} from "./constants";

type PageResult<T> = { items: T[]; nextCursor?: string };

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

function invalidateAdmin(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
  scope: "partners" | "jobs" | "disputes" | "articles",
) {
  if (!userId) return Promise.resolve();
  return queryClient.invalidateQueries({
    queryKey: ["user", userId, "admin", scope],
  });
}

async function fetchPage<T>(path: string): Promise<PageResult<T>> {
  const response = await apiRequest<T[]>(path, {
    accessToken: await accessToken(),
  });
  return { items: response.data, nextCursor: response.meta?.nextCursor };
}

export function useAdminPartners(userId: string | null, status: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminPartners(userId ?? "anonymous", status || "all"),
    enabled: Boolean(userId),
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(ADMIN_PAGE_SIZE) });
      if (status) params.set("status", status);
      if (pageParam) params.set("cursor", pageParam);
      return fetchPage<PartnerProfile>(`/admin/partners?${params.toString()}`);
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useDecidePartner(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      partnerId: string;
      decision: PartnerDecision;
      reasonCode: KaryaReasonCode;
    }) => {
      const body = {
        decision: payload.decision,
        reasonCode: payload.reasonCode,
      };
      const response = await apiRequest<PartnerProfile>(
        `/admin/partners/${encodeURIComponent(payload.partnerId)}/decision`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(
            JSON.stringify([payload.partnerId, body]),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateAdmin(queryClient, userId, "partners");
    },
  });
}

export function useAdminJobs(userId: string | null, status: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminJobs(userId ?? "anonymous", status || "all"),
    enabled: Boolean(userId),
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(ADMIN_PAGE_SIZE) });
      if (status) params.set("status", status);
      if (pageParam) params.set("cursor", pageParam);
      return fetchPage<KaryaJob>(`/admin/jobs?${params.toString()}`);
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useDecideJob(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      jobId: string;
      decision: AdminJobDecision;
      reasonCode: KaryaReasonCode;
      fundingStatus?: string;
      revision?: number;
      note?: string;
    }) => {
      const body = {
        decision: payload.decision,
        reasonCode: payload.reasonCode,
        ...(payload.fundingStatus ? { fundingStatus: payload.fundingStatus } : {}),
        ...(payload.revision !== undefined ? { revision: payload.revision } : {}),
        ...(payload.note ? { note: payload.note } : {}),
      };
      const response = await apiRequest<KaryaJob>(
        `/admin/jobs/${encodeURIComponent(payload.jobId)}/decision`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify([payload.jobId, body])),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateAdmin(queryClient, userId, "jobs");
    },
  });
}

export function useAdminDisputes(userId: string | null, status: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminDisputes(userId ?? "anonymous", status || "all"),
    enabled: Boolean(userId),
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(ADMIN_PAGE_SIZE) });
      if (status) params.set("status", status);
      if (pageParam) params.set("cursor", pageParam);
      return fetchPage<AdminDispute>(`/admin/disputes?${params.toString()}`);
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useResolveDispute(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      disputeId: string;
      targetStatus: DisputeTargetStatus;
      resolution: string;
    }) => {
      const body = {
        targetStatus: payload.targetStatus,
        resolution: payload.resolution,
      };
      const response = await apiRequest<AdminDispute>(
        `/admin/disputes/${encodeURIComponent(payload.disputeId)}/resolve`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify([payload.disputeId, body])),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateAdmin(queryClient, userId, "disputes");
    },
  });
}

export function useArticleCategories(userId: string | null) {
  return useQuery({
    queryKey: ["user", userId ?? "anonymous", "admin", "article-categories"],
    enabled: Boolean(userId),
    retry: shouldRetryQuery,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const response = await apiRequest<ArticleCategory[]>(
        "/education/categories",
        { isPublic: true },
      );
      return response.data;
    },
  });
}

export function useEditorialArticles(userId: string | null, status: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminArticles(userId ?? "anonymous", status || "all"),
    enabled: Boolean(userId),
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(ADMIN_PAGE_SIZE) });
      if (status) params.set("status", status);
      if (pageParam) params.set("cursor", pageParam);
      return fetchPage<EditorialArticle>(`/admin/articles?${params.toString()}`);
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useEditorialArticle(
  userId: string | null,
  articleId: string | null,
) {
  return useQuery({
    queryKey: queryKeys.adminArticle(userId ?? "anonymous", articleId ?? "none"),
    enabled: Boolean(userId && articleId),
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<EditorialArticleDetail>(
        `/admin/articles/${encodeURIComponent(articleId ?? "")}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export interface ArticleWriteInput {
  slug: string;
  kind: ArticleKind;
  category: string;
  title: string;
  summary: string;
  body: string;
  sources: ArticleSource[];
  requiresClinicalReview: boolean;
}

export function useCreateArticle(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ArticleWriteInput) => {
      const response = await apiRequest<EditorialArticleDetail>(
        "/admin/articles",
        {
          method: "POST",
          body: input,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateAdmin(queryClient, userId, "articles");
    },
  });
}

export function useUpdateArticle(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ArticleWriteInput & { id: string; revision: number }) => {
      const { id, ...body } = input;
      const response = await apiRequest<EditorialArticleDetail>(
        `/admin/articles/${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          body,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateAdmin(queryClient, userId, "articles");
      if (userId) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.adminArticle(userId, variables.id),
        });
      }
    },
  });
}

export type ArticleTransition =
  | { action: "submit-review"; revision: number }
  | {
      action: "review";
      revision: number;
      decision: Extract<ArticleStatus, "REVISION_REQUIRED" | "REJECTED">;
      reason: string;
    }
  | { action: "publish"; revision: number }
  | { action: "archive"; revision: number; reason: string };

export function useArticleTransition(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      articleId,
      transition,
    }: {
      articleId: string;
      transition: ArticleTransition;
    }) => {
      const body =
        transition.action === "review"
          ? {
              revision: transition.revision,
              decision: transition.decision,
              reason: transition.reason,
            }
          : transition.action === "publish"
            ? {
                revision: transition.revision,
                confirmNoClinicalGuidance: true,
              }
            : transition.action === "archive"
              ? { revision: transition.revision, reason: transition.reason }
              : { revision: transition.revision };
      const response = await apiRequest<EditorialArticleDetail>(
        `/admin/articles/${encodeURIComponent(articleId)}/${transition.action}`,
        {
          method: "POST",
          body,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async (_data, variables) => {
      await invalidateAdmin(queryClient, userId, "articles");
      if (userId) {
        await queryClient.invalidateQueries({
          queryKey: queryKeys.adminArticle(userId, variables.articleId),
        });
      }
    },
  });
}

/** Copy for a rejected admin action, mapped from the API error envelope. */
export function adminErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 400) {
      return "Permintaan tidak lengkap. Periksa kolom yang wajib diisi.";
    }
    if (error.status === 403) {
      return "Akunmu tidak punya izin untuk tindakan ini, atau kamu tidak boleh menyetujui konten karyamu sendiri.";
    }
    if (error.status === 404) {
      return "Data tidak ditemukan. Mungkin sudah diubah di tab lain.";
    }
    if (error.status === 409) {
      return "Data sudah berubah di tab lain. Muat ulang lalu coba lagi.";
    }
    if (error.status === 422) {
      return "Tindakan ditolak aturan domain. Periksa status, pendanaan, sumber, atau kelayakan klinis.";
    }
    if (error.status === 429) {
      return "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan sedang tidak tersedia. Coba lagi nanti.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}