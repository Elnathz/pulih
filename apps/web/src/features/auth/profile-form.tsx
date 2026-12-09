"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserProfile } from "@pulih/contracts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingState } from "@/components/shared/loading-state";
import { apiRequest, ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { authErrorMessage } from "./auth-errors";
import { AuthErrorNotice } from "./auth-error-notice";
import { applyFieldErrors } from "./field-errors";
import { profileSchema, TIMEZONES, type ProfileInput } from "./schema";

const FIELDS = ["pseudonym", "timezone"] as const;

async function getAccessToken(): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/** `GET /me` — the backend profile, source of truth for role and status. */
export function useProfile(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.me(userId ?? "anonymous"),
    enabled: Boolean(userId),
    retry: (failureCount, error) => {
      if (
        error instanceof ApiClientError &&
        [401, 403, 404, 409].includes(error.status)
      ) {
        return false;
      }
      return failureCount < 1;
    },
    queryFn: async () => {
      const accessToken = await getAccessToken();
      const response = await apiRequest<UserProfile>("/me", { accessToken: accessToken ?? undefined });
      return response.data;
    },
  });
}

export function ProfileForm({ userId }: { userId?: string | null }) {
  const queryClient = useQueryClient();
  const profile = useProfile(userId ?? null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { pseudonym: "", timezone: "Asia/Jakarta", hideStreak: false },
  });

  // The form mirrors the server profile; it never invents values.
  React.useEffect(() => {
    if (!profile.data) return;
    reset({
      pseudonym: profile.data.username,
      timezone: profile.data.timezone,
      hideStreak: Boolean(profile.data.hideStreak),
    });
  }, [profile.data, reset]);

  // Show the active zone even when it is outside the curated list, otherwise the
  // browser would display a different option than the value actually submitted.
  const timezoneOptions = React.useMemo(() => {
    const current = profile.data?.timezone;
    if (current && !(TIMEZONES as readonly string[]).includes(current)) {
      return [...TIMEZONES, current];
    }
    return [...TIMEZONES];
  }, [profile.data?.timezone]);

  const mutation = useMutation({
    mutationFn: async (values: ProfileInput) => {
      const accessToken = await getAccessToken();
      const body: {
        username: string;
        timezone: string;
        hideStreak?: boolean;
      } = {
        username: values.pseudonym,
        timezone: values.timezone,
      };
      const nextHideStreak = Boolean(values.hideStreak);
      if (nextHideStreak !== Boolean(profile.data?.hideStreak)) {
        body.hideStreak = nextHideStreak;
      }
      const response = await apiRequest<UserProfile>("/me", {
        method: "PATCH",
        accessToken: accessToken ?? undefined,
        // PATCH /me accepts username, timezone, and hideStreak only (D-016, D-036).
        body,
      });
      return response.data;
    },
    onSuccess: async (data) => {
      setSaved(true);
      const id = userId ?? "anonymous";
      queryClient.setQueryData(queryKeys.me(id), data);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.me(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard(id) }),
      ]);
    },
  });

  const profileUnavailable = !userId || profile.isError || !profile.data;

  const onSubmit = handleSubmit(async (values) => {
    if (profileUnavailable) return;
    setFormError(null);
    setSaved(false);
    try {
      await mutation.mutateAsync(values);
    } catch (error) {
      const applied =
        error instanceof ApiClientError
          ? applyFieldErrors(setError, error.fields, FIELDS, {
              username: "pseudonym",
            })
          : 0;
      setFormError(
        applied > 0
          ? "Sebagian data ditolak server. Perbaiki yang ditandai lalu coba lagi."
          : authErrorMessage(error),
      );
    }
  });

  if (profile.isPending && userId) {
    return <LoadingState label="Memuat profil…" />;
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField
        id="pseudonym"
        label="Username"
        error={errors.pseudonym?.message}
        hint="Nama publik di Ruang Cerita dan komentar."
      >
        <Input
          id="pseudonym"
          disabled={profileUnavailable}
          aria-invalid={errors.pseudonym ? true : undefined}
          aria-describedby={describedBy(
            "pseudonym-hint",
            errors.pseudonym ? "pseudonym-error" : undefined,
          )}
          {...register("pseudonym")}
        />
      </FormField>

      <FormField
        id="timezone"
        label="Zona waktu"
        error={errors.timezone?.message}
        hint="Dipakai untuk menentukan awal hari pada check-in Nyala."
      >
        <Select
          id="timezone"
          disabled={profileUnavailable}
          aria-invalid={errors.timezone ? true : undefined}
          aria-describedby={describedBy(
            "timezone-hint",
            errors.timezone ? "timezone-error" : undefined,
          )}
          {...register("timezone")}
        >
          {timezoneOptions.map((zone) => (
            <option key={zone} value={zone}>
              {zone}
            </option>
          ))}
        </Select>
      </FormField>

      <label
        htmlFor="hide-streak"
        className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3.5 text-sm"
      >
        <Checkbox
          id="hide-streak"
          disabled={profileUnavailable}
          {...register("hideStreak")}
        />
        <span className="flex flex-col gap-1">
          <span className="font-medium text-foreground">
            Sembunyikan angka streak
          </span>
          <span className="text-xs leading-relaxed text-muted-foreground">
            Angka hari beruntun tidak ditampilkan di Dashboard dan Nyala.
            Catatan check-in dan milestone tetap tersimpan di akunmu.
          </span>
        </span>
      </label>

      {profile.isError ? (
        <AuthErrorNotice message={authErrorMessage(profile.error)} />
      ) : formError ? (
        <AuthErrorNotice message={formError} />
      ) : null}

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={profileUnavailable || isSubmitting || mutation.isPending}
        >
          {isSubmitting || mutation.isPending ? "Menyimpan…" : "Simpan profil"}
        </Button>
        {saved ? (
          <p role="status" className="text-xs text-muted-foreground">
            Tersimpan.
          </p>
        ) : null}
      </div>
    </form>
  );
}