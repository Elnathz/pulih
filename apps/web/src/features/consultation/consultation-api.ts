"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError, apiRequest } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AppointmentItem,
  AvailabilitySlotItem,
  CancelAppointmentInput,
  CreateAppointmentInput,
  CreateAvailabilitySlotInput,
  ProfessionalItem,
  RescheduleAppointmentInput,
} from "./constants";

async function accessToken(): Promise<string | undefined> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? undefined;
}

function newUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function useIdempotencyKeys() {
  const held = React.useRef<{ fingerprint: string; key: string } | null>(null);
  return {
    keyFor: (fingerprint: string) => {
      if (!held.current || held.current.fingerprint !== fingerprint) {
        held.current = { fingerprint, key: newUuid() };
      }
      return held.current.key;
    },
    reset: () => {
      held.current = null;
    },
  };
}

export function shouldRetryConsultationQuery(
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

export function consultationErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 401) {
      return "Sesimu sudah berakhir. Masuk kembali untuk melihat jadwal konsultasi.";
    }
    if (error.status === 403) {
      return "Akunmu belum memiliki izin untuk tindakan konsultasi ini.";
    }
    if (error.status === 404) {
      return "Jadwal atau janji temu tidak ditemukan.";
    }
    if (error.status === 409) {
      return "Slot atau status janji temu sudah berubah. Muat ulang daftar untuk melihat jadwal terbaru.";
    }
    if (error.status === 422) {
      return "Isian jadwal belum memenuhi ketentuan. Pastikan waktu di masa depan (15–180 menit) dan tanpa karakter < atau >.";
    }
    if (error.status === 429) {
      const wait = error.retryAfterSeconds;
      return wait
        ? `Terlalu banyak permintaan. Tunggu sekitar ${wait} detik lalu coba lagi.`
        : "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.";
    }
    if (error.status === 503) {
      return "Layanan jadwal konsultasi sedang tidak tersedia. Hubungi Healing119 di halaman Bantuan bila butuh bantuan segera.";
    }
    return "Permintaan konsultasi gagal diproses. Coba lagi sebentar.";
  }
  return "Terjadi kendala saat menghubungi layanan Pulih. Coba lagi sebentar.";
}

async function invalidateConsultation(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string | null,
) {
  if (!userId) return;
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: ["user", userId, "consultation"],
    }),
    queryClient.invalidateQueries({
      queryKey: queryKeys.notificationsScope(userId),
    }),
  ]);
}

export function useProfessionals(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.consultationProfessionals(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryConsultationQuery,
    queryFn: async () => {
      const response = await apiRequest<ProfessionalItem[]>("/professionals", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export function useProfessionalSlots(
  userId: string | null,
  professionalId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.professionalSlots(
      userId ?? "anonymous",
      professionalId ?? "none",
    ),
    enabled: Boolean(userId) && Boolean(professionalId) && enabled,
    retry: shouldRetryConsultationQuery,
    queryFn: async () => {
      if (!professionalId) return [];
      const response = await apiRequest<AvailabilitySlotItem[]>(
        `/professionals/${encodeURIComponent(professionalId)}/slots`,
        { accessToken: await accessToken() },
      );
      return response.data;
    },
  });
}

export function useAppointments(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.consultationAppointments(userId ?? "anonymous"),
    enabled: Boolean(userId) && enabled,
    retry: shouldRetryConsultationQuery,
    queryFn: async () => {
      const response = await apiRequest<AppointmentItem[]>("/appointments", {
        accessToken: await accessToken(),
      });
      return response.data;
    },
  });
}

export function useCreateAppointment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: CreateAppointmentInput) => {
      const response = await apiRequest<AppointmentItem>("/appointments", {
        method: "POST",
        body: input,
        idempotencyKey: keys.keyFor(JSON.stringify(input)),
        accessToken: await accessToken(),
      });
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateConsultation(queryClient, userId);
    },
    onError: async (error) => {
      if (
        error instanceof ApiClientError &&
        (error.status === 409 || error.status === 422)
      ) {
        keys.reset();
        await invalidateConsultation(queryClient, userId);
      }
    },
  });
}

export function useCancelAppointment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: {
      appointmentId: string;
      body: CancelAppointmentInput;
    }) => {
      const response = await apiRequest<AppointmentItem>(
        `/appointments/${encodeURIComponent(input.appointmentId)}/cancel`,
        {
          method: "POST",
          body: input.body,
          idempotencyKey: keys.keyFor(JSON.stringify(input)),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateConsultation(queryClient, userId);
    },
    onError: async (error) => {
      if (error instanceof ApiClientError && error.status === 409) {
        keys.reset();
        await invalidateConsultation(queryClient, userId);
      }
    },
  });
}

export function useRescheduleAppointment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (input: {
      appointmentId: string;
      body: RescheduleAppointmentInput;
    }) => {
      const response = await apiRequest<AppointmentItem>(
        `/appointments/${encodeURIComponent(input.appointmentId)}/reschedule`,
        {
          method: "POST",
          body: input.body,
          idempotencyKey: keys.keyFor(JSON.stringify(input)),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateConsultation(queryClient, userId);
    },
    onError: async (error) => {
      if (
        error instanceof ApiClientError &&
        (error.status === 409 || error.status === 422)
      ) {
        keys.reset();
        await invalidateConsultation(queryClient, userId);
      }
    },
  });
}

export function useConfirmAppointment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (appointmentId: string) => {
      const response = await apiRequest<AppointmentItem>(
        `/appointments/${encodeURIComponent(appointmentId)}/confirm`,
        {
          method: "POST",
          idempotencyKey: keys.keyFor(appointmentId),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateConsultation(queryClient, userId);
    },
    onError: async (error) => {
      if (error instanceof ApiClientError && error.status === 409) {
        keys.reset();
        await invalidateConsultation(queryClient, userId);
      }
    },
  });
}

export function useCompleteAppointment(userId: string | null) {
  const queryClient = useQueryClient();
  const keys = useIdempotencyKeys();
  return useMutation({
    mutationFn: async (appointmentId: string) => {
      const response = await apiRequest<AppointmentItem>(
        `/appointments/${encodeURIComponent(appointmentId)}/complete`,
        {
          method: "POST",
          idempotencyKey: keys.keyFor(appointmentId),
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      keys.reset();
      await invalidateConsultation(queryClient, userId);
    },
    onError: async (error) => {
      if (error instanceof ApiClientError && error.status === 409) {
        keys.reset();
        await invalidateConsultation(queryClient, userId);
      }
    },
  });
}

export function useCreateProfessionalSlot(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateAvailabilitySlotInput) => {
      const response = await apiRequest<AvailabilitySlotItem>(
        "/professional/slots",
        {
          method: "POST",
          body: input,
          accessToken: await accessToken(),
        },
      );
      return response.data;
    },
    onSuccess: async () => {
      await invalidateConsultation(queryClient, userId);
    },
  });
}
