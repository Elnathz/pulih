"use client";

import { useQuery } from "@tanstack/react-query";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { DashboardData, DashboardWindowDays } from "./constants";

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

function shouldRetryDashboardQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (
    error instanceof ApiClientError &&
    [400, 401, 403, 404, 409, 422, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

export async function fetchDashboardSummary(
  windowDays: DashboardWindowDays,
  fetchImpl?: typeof fetch,
): Promise<DashboardData> {
  const params = new URLSearchParams({ windowDays: String(windowDays) });
  const response = await apiRequest<DashboardData>(
    `/dashboard?${params.toString()}`,
    {
      isPublic: false,
      accessToken: await accessToken(),
      fetchImpl,
    },
  );
  return response.data;
}

/**
 * Owner-scoped recovery dashboard query (`WBS 2.10`, `GET /api/v1/dashboard`).
 */
export function useDashboardSummary(
  userId: string | null,
  windowDays: DashboardWindowDays,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.dashboardWindow(userId ?? "anonymous", windowDays),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryDashboardQuery,
    queryFn: () => fetchDashboardSummary(windowDays),
  });
}
