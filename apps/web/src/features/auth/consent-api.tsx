"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ConsentRecord, components } from "@pulih/contracts";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { ApiErrorNotice, type AuthApiErrorContext } from "./api-error-notice";

export type ConsentDocument = components["schemas"]["ConsentDocumentDto"];

function shouldRetryConsentQuery(failureCount: number, error: unknown): boolean {
  if (
    error instanceof ApiClientError &&
    [401, 403, 404, 409, 422, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

/** Active consents from `GET /me/consents`, keyed per user. */
export function useActiveConsents(
  userId: string | null,
  enabled = true,
  options?: { redirectOnUnauthorized?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.consents(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryConsentQuery,
    queryFn: async () => {
      const response = await apiRequest<ConsentRecord[]>("/me/consents", {
        accessToken: await accessToken(),
        redirectOnUnauthorized: options?.redirectOnUnauthorized,
      });
      return response.data;
    },
  });
}

/**
 * Required Terms and Privacy document versions + HTTPS URLs from
 * `GET /me/consent-versions` (D-025). Answers 503 until the server configures
 * approved documents.
 */
export function useRequiredConsentDocuments(
  userId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.consentVersions(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryConsentQuery,
    queryFn: async () => {
      const response = await apiRequest<ConsentDocument[]>(
        "/me/consent-versions",
        {
          accessToken: await accessToken(),
        },
      );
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