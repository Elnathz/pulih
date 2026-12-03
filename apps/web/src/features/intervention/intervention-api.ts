"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ConsentPurpose, UserProfile } from "@pulih/contracts";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  CreateInterventionSessionPayload,
  InterventionSession,
  InterventionTemplate,
  InterventionTrigger,
} from "./constants";

/** Mirrors `OptionalConsentVersionDto` from PR #18 (`GET /me/optional-consent-versions`). */
export interface OptionalConsentVersion {
  purpose: Extract<
    ConsentPurpose,
    "screening" | "intervention" | "partner_summary" | "notifications"
  >;
  version: string;
  documentUrl?: string;
}

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

export async function fetchInterventionTemplates(
  trigger?: InterventionTrigger | null,
  urgeLevel?: number | null,
  fetchImpl?: typeof fetch,
): Promise<InterventionTemplate[]> {
  const params = new URLSearchParams();
  if (trigger) params.set("trigger", trigger);
  if (urgeLevel !== null && urgeLevel !== undefined) {
    params.set("urgeLevel", String(urgeLevel));
  }
  const suffix = params.toString();
  const path = suffix
    ? `/interventions/templates?${suffix}`
    : "/interventions/templates";

  const response = await apiRequest<InterventionTemplate[]>(path, {
    isPublic: true,
    fetchImpl,
  });
  return response.data;
}

/**
 * Public template lookup. Retries are disabled so network outages switch to
 * the static offline fallback immediately without delaying distressed users.
 */
export function useInterventionTemplates(
  trigger: InterventionTrigger | null,
  urgeLevel: number | null,
) {
  return useQuery({
    queryKey: queryKeys.interventionTemplates(trigger ?? undefined, urgeLevel),
    enabled: trigger !== null,
    retry: false,
    staleTime: 60_000,
    queryFn: () => fetchInterventionTemplates(trigger, urgeLevel),
  });
}

function shouldRetryPrivateOnJeda(failureCount: number, error: unknown): boolean {
  if (
    error instanceof ApiClientError &&
    [401, 403, 404, 409, 422, 503].includes(error.status)
  ) {
    return false;
  }
  return failureCount < 1;
}

/**
 * Reads `GET /me` without redirecting on 401 so public `/jeda` remains usable
 * even if a stored session cookie has expired (`TDD 798`).
 */
export function useJedaProfile(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.me(userId ?? "anonymous"),
    enabled: Boolean(userId),
    retry: shouldRetryPrivateOnJeda,
    queryFn: async () => {
      const response = await apiRequest<UserProfile>("/me", {
        isPublic: false,
        redirectOnUnauthorized: false,
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

/**
 * Reads `GET /me/optional-consent-versions` (`PR #18`), gracefully returning
 * `[]` if an environment has not deployed the endpoint yet (`404`).
 */
export function useOptionalConsentVersions(
  userId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.optionalConsentVersions(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryPrivateOnJeda,
    queryFn: async () => {
      try {
        const response = await apiRequest<OptionalConsentVersion[]>(
          "/me/optional-consent-versions",
          {
            isPublic: false,
            redirectOnUnauthorized: false,
            accessToken: await accessToken(),
          },
        );
        return response.data;
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 404) {
          return [] as OptionalConsentVersion[];
        }
        throw error;
      }
    },
  });
}

export function useInterventionSessions(
  userId: string | null,
  enabled = true,
  limit = 5,
) {
  return useQuery({
    queryKey: queryKeys.interventionSessions(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryPrivateOnJeda,
    queryFn: async () => {
      const response = await apiRequest<InterventionSession[]>(
        `/interventions/sessions?limit=${limit}`,
        {
          isPublic: false,
          redirectOnUnauthorized: false,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
  });
}

export interface SaveInterventionSessionVars {
  payload: CreateInterventionSessionPayload;
  idempotencyKey: string;
}

export function useCreateInterventionSession(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ payload, idempotencyKey }: SaveInterventionSessionVars) => {
      const response = await apiRequest<InterventionSession>(
        "/interventions/sessions",
        {
          method: "POST",
          body: payload,
          idempotencyKey,
          accessToken: await accessToken(),
          isPublic: false,
          redirectOnUnauthorized: false,
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.interventionSessions(userId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.dashboard(userId),
        }),
      ]);
    },
  });
}

export interface GrantInterventionConsentVars {
  version: string;
  consentId: string;
  idempotencyKey: string;
}

export function useGrantInterventionConsent(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: GrantInterventionConsentVars) => {
      const response = await apiRequest("/me/consents", {
        method: "POST",
        accessToken: await accessToken(),
        idempotencyKey: vars.idempotencyKey,
        isPublic: false,
        redirectOnUnauthorized: false,
        body: {
          purpose: "intervention",
          version: vars.version,
          granted: true,
          consentId: vars.consentId,
        },
      });
      return response.data;
    },
    onSuccess: async () => {
      if (!userId) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.consents(userId),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.dashboard(userId),
        }),
      ]);
    },
  });
}
