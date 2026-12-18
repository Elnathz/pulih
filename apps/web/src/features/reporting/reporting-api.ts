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
  GUEST_TOKEN_STORAGE_KEY,
  LAST_REPORT_ID_STORAGE_KEY,
  REPORT_EVIDENCE_MAX_ITEMS,
  REPORT_PAGE_SIZE,
  REPORT_QUEUE_PAGE_SIZE,
  reportEvidenceValidationError,
  type CreateGamblingReportRequest,
  type CreateGamblingReportResult,
  type GamblingReportDetail,
  type GamblingReportStatus,
  type GamblingReportSummary,
  type ModerationGamblingReport,
  type ReportEvidenceInput,
  type ReportSignedDownload,
  type ReportSignedUpload,
  type TransitionGamblingReportRequest,
} from "./constants";

/**
 * Caller input for a new report. `enableTracking` is optional here even though
 * the generated type marks it required, because the DTO defaults it to true.
 */
export type NewReportInput = Omit<
  CreateGamblingReportRequest,
  "enableTracking"
> & { enableTracking?: boolean };

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

/**
 * Copied from the moderation client: retrying a rejected request just burns the
 * rate limit, so only unexpected failures get a second try.
 */
export function shouldRetryReportingQuery(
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

function invalidateReports(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
  options: { includeUserReportsPrefix?: boolean } = {},
) {
  const scoped = userId
    ? [
        ["user", userId, "reports"],
        ["user", userId, "moderation", "gambling-reports"],
      ]
    : [];
  const tasks: Array<Promise<void>> = [
    ...scoped.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    queryClient.invalidateQueries({ queryKey: ["public", "reports"] }),
  ];
  if (!userId && options.includeUserReportsPrefix) {
    tasks.push(
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === "user" && query.queryKey[2] === "reports",
      }),
    );
  }
  return Promise.all(tasks);
}

/**
 * The guest tracking token is returned exactly once at creation. It is kept in
 * `sessionStorage` only, so it lives for the tab and not for the shared device
 * (the token must never reach the URL, where logs and referrers would leak it).
 */
export function readGuestReportToken(reportId: string): string | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(GUEST_TOKEN_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed[reportId] ?? null;
  } catch {
    return null;
  }
}

export function rememberGuestReportToken(reportId: string, token: string): void {
  if (typeof window === "undefined") return;
  const existing = window.sessionStorage.getItem(GUEST_TOKEN_STORAGE_KEY);
  let parsed: Record<string, string> = {};
  try {
    parsed = existing ? (JSON.parse(existing) as Record<string, string>) : {};
  } catch {
    parsed = {};
  }
  parsed[reportId] = token;
  window.sessionStorage.setItem(GUEST_TOKEN_STORAGE_KEY, JSON.stringify(parsed));
}

/**
 * Remembers the report a guest just created so `/lapor/status` can prefill both
 * fields. Stored beside the token, in `sessionStorage` only.
 */
export function rememberLastReportId(reportId: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(LAST_REPORT_ID_STORAGE_KEY, reportId);
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: NewReportInput) => {
      const token = await accessToken();
      const body: CreateGamblingReportRequest = {
        ...input,
        // Always explicit: the generated type marks this required even though
        // the DTO treats it as optional.
        enableTracking: token ? true : (input.enableTracking ?? true),
      };
      const response = await apiRequest<CreateGamblingReportResult>("/reports", {
        method: "POST",
        body,
        idempotencyKey: keys.keyFor(JSON.stringify(body)),
        accessToken: token,
        redirectOnUnauthorized: Boolean(token),
      });
      return response.data;
    },
    onSuccess: async (data) => {
      keys.reset();
      // Only the guest flow hands out a one-time token; a signed-in owner can
      // always read their report from `/reports/mine`.
      if (data.reporterType === "GUEST" && data.guestTrackingToken) {
        rememberGuestReportToken(data.id, data.guestTrackingToken);
        // Prefill the status lookup, which is the only way back for a guest.
        rememberLastReportId(data.id);
      }
      await invalidateReports(queryClient, null, {
        includeUserReportsPrefix: data.reporterType === "USER",
      });
    },
  });
}

export function useReportDetail(
  reportId: string | null,
  options: { guestToken?: string | null; attempt?: number; enabled?: boolean } = {},
) {
  const { guestToken, attempt = 0, enabled = true } = options;
  const trimmedGuestToken = guestToken?.trim() || undefined;
  return useQuery({
    queryKey: ["public", "reports", "detail", reportId ?? "none", attempt],
    enabled: Boolean(reportId) && enabled,
    retry: shouldRetryReportingQuery,
    queryFn: async () => {
      // Explicit guest token lookup stays isolated from any active browser
      // session and never redirects a public visitor to /login on 401.
      const token = trimmedGuestToken ? undefined : await accessToken();
      const response = await apiRequest<GamblingReportDetail>(
        `/reports/${encodeURIComponent(reportId!)}`,
        {
          accessToken: token,
          headers: trimmedGuestToken
            ? { "X-Report-Token": trimmedGuestToken }
            : undefined,
          redirectOnUnauthorized: trimmedGuestToken ? false : true,
        },
      );
      return response.data;
    },
  });
}

export function useMyReports(userId: string | null) {
  return useInfiniteQuery({
    queryKey: queryKeys.myReports(userId ?? "anonymous"),
    enabled: Boolean(userId),
    retry: shouldRetryReportingQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(REPORT_PAGE_SIZE) });
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<GamblingReportSummary[]>(
        `/reports/mine?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return { items: response.data, nextCursor: response.meta?.nextCursor };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

/**
 * Signs and PUTs one evidence file. Guests cannot attach files (`D-035`), so
 * the caller must be signed in; the API returns 422 otherwise.
 */
export function useSignEvidenceUpload() {
  return useMutation({
    mutationFn: async (file: File): Promise<ReportEvidenceInput> => {
      const invalid = reportEvidenceValidationError(file);
      if (invalid) throw new Error(invalid);

      const token = await accessToken();
      if (!token) {
        throw new Error("Masuk dulu untuk melampirkan bukti.");
      }

      const signed = await apiRequest<ReportSignedUpload>("/reports/upload-sign", {
        method: "POST",
        body: { fileName: file.name, mime: file.type, sizeBytes: file.size },
        accessToken: token,
      });

      const upload = await fetch(signed.data.uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      if (!upload.ok) {
        throw new Error("Unggahan berkas gagal di penyimpanan. Coba lagi.");
      }

      // The MIME allowlist was checked above, so the narrowing is safe here.
      return {
        objectKey: signed.data.objectKey,
        mime: file.type as ReportEvidenceInput["mime"],
        sizeBytes: file.size,
      };
    },
  });
}

export function useSignEvidenceDownload(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { reportId: string; evidenceId: string }) => {
      const response = await apiRequest<ReportSignedDownload>(
        `/reports/${encodeURIComponent(payload.reportId)}/evidences/${encodeURIComponent(
          payload.evidenceId,
        )}/sign-download`,
        { method: "POST", accessToken: await accessToken() },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateReports(queryClient, userId);
    },
  });
}

export function useModerationReportQueue(
  userId: string | null,
  status: GamblingReportStatus | "ALL",
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.moderationReportQueue(
      userId ?? "anonymous",
      status,
    ),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryReportingQuery,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(REPORT_QUEUE_PAGE_SIZE),
      });
      if (status !== "ALL") params.set("status", status);
      if (pageParam) params.set("cursor", pageParam);
      const response = await apiRequest<ModerationGamblingReport[]>(
        `/moderation/gambling-reports?${params.toString()}`,
        { accessToken: await accessToken() },
      );
      return { items: response.data, nextCursor: response.meta?.nextCursor };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useTransitionReport(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (payload: {
      reportId: string;
      input: TransitionGamblingReportRequest;
    }) => {
      const response = await apiRequest<GamblingReportDetail>(
        `/moderation/gambling-reports/${encodeURIComponent(
          payload.reportId,
        )}/transition`,
        {
          method: "POST",
          body: payload.input,
          idempotencyKey: keys.keyFor(
            JSON.stringify([payload.reportId, payload.input]),
          ),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateReports(queryClient, userId);
    },
  });
}

/** True when the report already carries the maximum number of evidence files. */
export function evidenceSlotsLeft(attached: number): number {
  return Math.max(0, REPORT_EVIDENCE_MAX_ITEMS - attached);
}

/**
 * Copy for a failed reporting call, including the wait from `Retry-After` when
 * the API sends one. The header must be exposed through CORS to be readable
 * here; `app.setup.ts` does that.
 */
export function reportingErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (
      error.code === "NETWORK_UNAVAILABLE" ||
      error.code === "INVALID_RESPONSE"
    ) {
      return safeErrorMessage(error);
    }
    if (error.status === 429) {
      const wait = error.retryAfterSeconds;
      return wait
        ? `Terlalu banyak percobaan. Coba lagi dalam ${wait} detik.`
        : "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
    }
    if (error.status === 403) {
      return "Akunmu tidak punya izin untuk tindakan ini, atau kamu mencoba menindak laporan sendiri.";
    }
    if (error.status === 404) {
      return "Laporan tidak ditemukan, atau tautan pelacakannya tidak cocok.";
    }
    if (error.status === 409) {
      return "Status sudah berubah di tab lain, atau kunci idempotensi dipakai untuk isi berbeda. Muat ulang lalu coba lagi.";
    }
    if (error.status === 422) {
      return "Permintaan tidak valid untuk status ini. Periksa isian dan lampirannya.";
    }
    if (error.status === 503) {
      return "Layanan pelaporan sedang tidak tersedia. Coba lagi nanti.";
    }
    return safeErrorMessage(error);
  }
  return safeErrorMessage(error);
}
