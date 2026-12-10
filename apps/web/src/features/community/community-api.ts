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
  POST_MAX_LENGTH,
  COMMENT_MAX_LENGTH,
  type CommunityBlock,
  type CommunityCircle,
  type CommunityComment,
  type CommunityPost,
  type CommunityPostCategory,
  type CommunityStatus,
  type CreateCommentPayload,
  type ReportReasonCode,
} from "./constants";

// List endpoints return the bare array in `data` with the cursor in `meta`
// (`listFeed` returns PostListEnvelopeDto). apiRequest already unwraps the
// shared `{data, meta}` envelope, so the generic is the array itself.
type PostListBody = CommunityPost[];
type CommentListBody = CommunityComment[];
type PostBody = components["schemas"]["PostEnvelopeDto"]["data"];
type CommentBody = components["schemas"]["CommentEnvelopeDto"]["data"];
type ReportBody = components["schemas"]["ReportEnvelopeDto"]["data"];
type CircleBody = components["schemas"]["CircleEnvelopeDto"]["data"];
type SupportState = components["schemas"]["SupportStateDto"];
type BookmarkState = components["schemas"]["BookmarkStateDto"];
type BlockState = components["schemas"]["BlockStateDto"];

const FEED_PAGE_SIZE = 20;
const COMMENT_PAGE_SIZE = 30;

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

function invalidateCommunity(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
) {
  if (!userId) return Promise.resolve();
  return queryClient.invalidateQueries({
    queryKey: ["user", userId, "community"],
  });
}

export interface FeedFilters {
  category?: CommunityPostCategory;
  bookmarkedOnly?: boolean;
  /** Recovery Circle thread (`D-037`); empty means the general Ruang Cerita feed. */
  circleId?: string;
}

export function feedFilterKey(filters: FeedFilters): string {
  return `${filters.category ?? "all"}:${filters.bookmarkedOnly ? "saved" : "all"}:${filters.circleId ?? "general"}`;
}

export function useCommunityStatus(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.communityStatus(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<CommunityStatus>("/community/status", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export function useCommunityFeed(
  userId: string | null,
  filters: FeedFilters,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.communityFeed(
      userId ?? "anonymous",
      feedFilterKey(filters),
    ),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(FEED_PAGE_SIZE),
      });
      if (filters.category) params.set("category", filters.category);
      if (filters.bookmarkedOnly) params.set("bookmarkedOnly", "true");
      if (filters.circleId) params.set("circleId", filters.circleId);
      if (pageParam) params.set("cursor", pageParam);

      const response = await apiRequest<PostListBody>(
        `/community/posts?${params.toString()}`,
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

export function useMyPosts(userId: string | null, enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.communityMine(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(FEED_PAGE_SIZE) });
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<PostListBody>(
        `/community/posts/mine?${params.toString()}`,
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

export function useCommunityPost(
  userId: string | null,
  postId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.communityPost(userId ?? "anonymous", postId),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<PostBody>(
        `/community/posts/${encodeURIComponent(postId)}`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useCommunityComments(
  userId: string | null,
  postId: string,
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.communityComments(
      userId ?? "anonymous",
      postId,
    ),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(COMMENT_PAGE_SIZE),
      });
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<CommentListBody>(
        `/community/posts/${encodeURIComponent(postId)}/comments?${params.toString()}`,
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

export function useCreatePost(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      category: CommunityPostCategory;
      body: string;
      circleId?: string;
    }) => {
      const body = {
        category: payload.category,
        body: payload.body,
        ...(payload.circleId ? { circleId: payload.circleId } : {}),
      };
      const response = await apiRequest<PostBody>("/community/posts", {
        method: "POST",
        body,
        idempotencyKey: keys.keyFor(JSON.stringify(body)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useUpdatePost(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      postId: string;
      revision: number;
      category: CommunityPostCategory;
      body: string;
    }) => {
      const response = await apiRequest<PostBody>(
        `/community/posts/${encodeURIComponent(payload.postId)}`,
        {
          method: "PATCH",
          body: {
            revision: payload.revision,
            category: payload.category,
            body: payload.body,
          },
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useDeletePost(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string) => {
      const response = await apiRequest<PostBody>(
        `/community/posts/${encodeURIComponent(postId)}`,
        { method: "DELETE", accessToken: await accessToken() },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useCreateComment(userId: string | null, postId: string) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      body: string;
      parentId?: string;
    }) => {
      const body: CreateCommentPayload = {
        body: payload.body.slice(0, COMMENT_MAX_LENGTH),
        ...(payload.parentId ? { parentId: payload.parentId } : {}),
      };
      const response = await apiRequest<CommentBody>(
        `/community/posts/${encodeURIComponent(postId)}/comments`,
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify([postId, body])),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useSupportPost(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { postId: string; supported: boolean }) => {
      const response = await apiRequest<SupportState>(
        `/community/posts/${encodeURIComponent(payload.postId)}/support`,
        {
          method: payload.supported ? "PUT" : "DELETE",
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useBookmarkPost(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { postId: string; bookmarked: boolean }) => {
      const response = await apiRequest<BookmarkState>(
        `/community/posts/${encodeURIComponent(payload.postId)}/bookmark`,
        {
          method: payload.bookmarked ? "PUT" : "DELETE",
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useCommunityBlocks(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.communityBlocks(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<CommunityBlock[]>(
        "/community/blocks",
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useCommunityCircles(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.communityCircles(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryQuery,
    queryFn: async () => {
      const response = await apiRequest<CommunityCircle[]>(
        "/community/circles",
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useSetCircleMembership(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { circleId: string; joined: boolean }) => {
      const response = await apiRequest<CircleBody>(
        `/community/circles/${encodeURIComponent(payload.circleId)}/join`,
        {
          method: payload.joined ? "POST" : "DELETE",
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      // Membership changes the circle list's memberCount/joined flags and
      // gates whether the composer shows, so refresh the whole community scope.
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useBlockUser(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      targetUserId: string;
      blocked: boolean;
    }) => {
      const response = await apiRequest<BlockState>(
        `/community/blocks/${encodeURIComponent(payload.targetUserId)}`,
        {
          method: payload.blocked ? "PUT" : "DELETE",
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateCommunity(queryClient, userId);
    },
  });
}

export function useReportContent(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      targetType: "POST" | "COMMENT";
      targetId: string;
      reasonCode: ReportReasonCode;
      note?: string;
    }) => {
      const body = {
        targetType: payload.targetType,
        targetId: payload.targetId,
        reasonCode: payload.reasonCode,
        ...(payload.note ? { note: payload.note } : {}),
      };
      const response = await apiRequest<ReportBody>(
        "/community/reports",
        {
          method: "POST",
          body,
          idempotencyKey: keys.keyFor(JSON.stringify(body)),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateCommunity(queryClient, userId);
    },
  });
}

/** Copy for a rejected write, mapped from the API error envelope. */
export function communityErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 503) {
      return "Ruang Cerita sedang mode baca-saja. Coba lagi saat moderator membuka kembali fitur tulis.";
    }
    if (error.status === 403) {
      return "Akunmu sedang dibatasi menulis di Ruang Cerita.";
    }
    if (error.status === 429) {
      return "Kamu terlalu sering mengirim. Tunggu beberapa menit lalu coba lagi.";
    }
    if (error.status === 422) {
      return "Isi kiriman memuat tautan, kontak, atau promosi yang tidak diizinkan. Tulis ulang tanpa itu.";
    }
    if (error.status === 409) {
      return "Isi kiriman sudah berubah di tab lain, atau laporan serupa masih terbuka. Muat ulang lalu coba lagi.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}

export { POST_MAX_LENGTH, COMMENT_MAX_LENGTH };
