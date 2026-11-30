"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ConsentRecord } from "@pulih/contracts";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ApiErrorNotice, type AuthApiErrorContext } from "./api-error-notice";

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

/** Active consents from `GET /me/consents`, keyed per user. */
export function useActiveConsents(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.consents(userId ?? "anonymous"),
    enabled: Boolean(userId),
    queryFn: async () => {
      const response = await apiRequest<ConsentRecord[]>("/me/consents", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export interface ConsentMutationInput {
  purpose: ConsentRecord["purpose"];
  version: string;
  granted: boolean;
  /** Record id: from the grant response for a revoke, fresh UUID for a grant. */
  consentId: string;
  /** One key per action, reused verbatim on retry (D-021). */
  idempotencyKey: string;
}

/**
 * `POST /me/consents`. Requires the `Idempotency-Key` header (D-021); the
 * response carries the authoritative record id used for the next revoke (D-018).
 */
export function useConsentMutation(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ConsentMutationInput) => {
      const response = await apiRequest<ConsentRecord>("/me/consents", {
        method: "POST",
        accessToken: await accessToken(),
        idempotencyKey: input.idempotencyKey,
        body: {
          purpose: input.purpose,
          version: input.version,
          granted: input.granted,
          consentId: input.consentId,
        },
      });
      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.consents(userId ?? "anonymous"),
      });
    },
  });
}

/** Context-aware error notice for consent calls (409/422/503 have separate copy). */
export function consentErrorNode(error: unknown): React.ReactNode {
  if (!(error instanceof ApiClientError)) return null;
  const context: AuthApiErrorContext = "consent";
  if ([409, 422, 429, 503].includes(error.status)) {
    return (
      <ApiErrorNotice
        status={error.status as 409 | 422 | 429 | 503}
        context={context}
        requestId={error.requestId}
      />
    );
  }
  return null;
}