"use client";

import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { CurrentScreeningInstrument } from "./constants";

export async function fetchCurrentScreeningInstrument(
  fetchImpl?: typeof fetch,
): Promise<CurrentScreeningInstrument> {
  const response = await apiRequest<CurrentScreeningInstrument>(
    "/screening/instruments/current",
    {
      isPublic: true,
      redirectOnUnauthorized: false,
      fetchImpl,
    },
  );
  return response.data;
}

/**
 * Public check for screening stage (`REFLECTION_ONLY` before Gate G02).
 * Retries are disabled so network outages fall back to local reflection at once.
 */
export function useCurrentScreeningInstrument() {
  return useQuery({
    queryKey: queryKeys.screeningInstrument(),
    retry: false,
    staleTime: 60_000,
    queryFn: () => fetchCurrentScreeningInstrument(),
  });
}
