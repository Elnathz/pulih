"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Textarea } from "@/components/ui/textarea";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { formatDateTimeId, formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  APPOINTMENT_NOTE_MAX_LENGTH,
  CANCEL_REASON_MAX_LENGTH,
  appointmentStatusLabel,
  canCancelAppointment,
  canRescheduleAppointment,
  consultationPortraitSrc,
  professionalCategoryLabel,
  slotKindLabel,
  validateConsultationText,
  type AppointmentItem,
} from "./constants";
import {
  consultationErrorMessage,
  useAppointments,
  useCancelAppointment,
  useProfessionals,
  useRescheduleAppointment,
} from "./consultation-api";
import { OfficialReferralBanner } from "./sandbox-notices";
import { SlotPicker } from "./slot-picker";

function AppointmentCard({
  appointment,
  userId,
  canUserReschedule,
  canUserCancel,
  onNoticed,
}: {
  appointment: AppointmentItem;
  userId: string | null;
  canUserReschedule: boolean;
  canUserCancel: boolean;
  onNoticed: (message: string) => void;
}) {
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelClientError, setCancelClientError] = React.useState<string | null>(
    null,
  );

  const [rescheduleOpen, setRescheduleOpen] = React.useState(false);
  const [newSlotId, setNewSlotId] = React.useState<string | null>(null);
  const [rescheduleNote, setRescheduleNote] = React.useState("");
  const [rescheduleClientError, setRescheduleClientError] = React.useState<
    string | null
  >(null);

  const cancelMutation = useCancelAppointment(userId);
  const rescheduleMutation = useRescheduleAppointment(userId);

  const canCancel =
    canUserCancel && canCancelAppointment(appointment.status);
  const canReschedule =
    canUserReschedule && canRescheduleAppointment(appointment.status);
  const isFree = appointment.slot.kind === "FREE_INTRO";

  function submitCancel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const err = validateConsultationText(
      cancelReason,
      CANCEL_REASON_MAX_LENGTH,
      "Alasan pembatalan",
    );
    if (err) {
      setCancelClientError(err);
      return;
    }
    setCancelClientError(null);
    const trimmed = cancelReason.trim();
    cancelMutation.mutate(
      {
        appointmentId: appointment.id,
        body: trimmed ? { reason: trimmed } : {},
      },
      {
        onSuccess: () => {
          setCancelOpen(false);
          setCancelReason("");
          onNoticed("Janji temu dibatalkan.");
        },
      },
    );
  }

  function submitReschedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newSlotId) {
      setRescheduleClientError("Pilih slot pengganti terlebih dahulu.");
      return;
    }
    const err = validateConsultationText(
      rescheduleNote,
      APPOINTMENT_NOTE_MAX_LENGTH,
      "Catatan jadwal ulang",
    );
    if (err) {
      setRescheduleClientError(err);
      return;
    }
    setRescheduleClientError(null);
    const trimmed = rescheduleNote.trim();
    rescheduleMutation.mutate(
      {
        appointmentId: appointment.id,
        body: {
          newSlotId,
          ...(trimmed ? { note: trimmed } : {}),
        },
      },
      {
        onSuccess: () => {
          setRescheduleOpen(false);
          setNewSlotId(null);
          setRescheduleNote("");
          onNoticed("Janji temu berhasil dijadwalkan ulang.");
        },
      },
    );
  }

  const cancelError =
    cancelClientError ??
    (cancelMutation.isError
      ? consultationErrorMessage(cancelMutation.error)
      : null);
  const rescheduleError =
    rescheduleClientError ??
    (rescheduleMutation.isError
      ? consultationErrorMessage(rescheduleMutation.error)
      : null);

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {appointment.professional.displayName}
            </h3>
            <span
              className={cn(
                "tabular-nums-idr inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                isFree
                  ? "bg-secondary text-secondary-foreground"
                  : "border border-warm-cta/25 bg-warm-cta/10 text-warm-cta",
              )}
            >
              {isFree
                ? "Gratis"
                : appointment.slot.feeIdr
                  ? `Berbayar · ${formatIdr(appointment.slot.feeIdr)}`
                  : "Berbayar"}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {professionalCategoryLabel(appointment.professional.category)}
          </p>
        </div>
        <Badge variant="secondary">
          {appointmentStatusLabel(appointment.status)}
        </Badge>
      </div>

      <div className="flex flex-col gap-1 text-sm text-foreground">
        <span className="flex flex-wrap items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <span>
            {formatDateTimeId(appointment.slot.startsAt)} s.d.{" "}
            {formatDateTimeId(appointment.slot.endsAt)}
          </span>
        </span>
        <span className="text-xs text-muted-foreground">
          {slotKindLabel(appointment.slot.kind)}
        </span>
      </div>

      {appointment.note ? (
        <p className="break-words rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">
          Catatanmu: {appointment.note}
        </p>
      ) : null}

      {appointment.cancelReason ? (
        <p className="break-words text-xs text-muted-foreground">
          Alasan batal: {appointment.cancelReason}
        </p>
      ) : null}

      {canReschedule || canCancel ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {canReschedule ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              aria-expanded={rescheduleOpen}
              onClick={() => {
                setRescheduleOpen((prev) => {
                  const next = !prev;
                  if (!next) {
                    setNewSlotId(null);
                    setRescheduleNote("");
                    setRescheduleClientError(null);
                    rescheduleMutation.reset();
                  }
                  return next;
                });
                setCancelOpen(false);
                setCancelReason("");
                setCancelClientError(null);
                cancelMutation.reset();
              }}
            >
              {rescheduleOpen ? "Tutup ubah jadwal" : "Jadwalkan ulang"}
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              aria-expanded={cancelOpen}
              onClick={() => {
                setCancelOpen((prev) => {
                  const next = !prev;
                  if (!next) {
                    setCancelReason("");
                    setCancelClientError(null);
                    cancelMutation.reset();
                  }
                  return next;
                });
                setRescheduleOpen(false);
                setNewSlotId(null);
                setRescheduleNote("");
                setRescheduleClientError(null);
                rescheduleMutation.reset();
              }}
            >
              {cancelOpen ? "Tutup pembatalan" : "Batalkan janji"}
            </Button>
          ) : null}
        </div>
      ) : null}

      {rescheduleOpen ? (
        <form
          className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-3.5"
          onSubmit={submitReschedule}
          noValidate
        >
          <p className="text-sm font-medium text-foreground">
            Pilih jadwal pengganti
          </p>
          <SlotPicker
            userId={userId}
            professionalId={appointment.professional.id}
            selectedSlotId={newSlotId}
            onSelectSlot={(slot) => {
              setNewSlotId(slot.id);
              setRescheduleClientError(null);
            }}
            compact
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`reschedule-note-${appointment.id}`}
              className="text-xs font-medium text-foreground"
            >
              Catatan tambahan (opsional)
            </label>
            <Textarea
              id={`reschedule-note-${appointment.id}`}
              rows={2}
              maxLength={APPOINTMENT_NOTE_MAX_LENGTH}
              value={rescheduleNote}
              onChange={(event) => setRescheduleNote(event.target.value)}
            />
          </div>
          {rescheduleError ? (
            <div className="flex flex-col gap-1">
              <FieldMessage invalid role="alert">
                {rescheduleError}
              </FieldMessage>
              <Link
                href="/bantuan"
                className="inline-flex min-h-11 w-fit items-center text-xs font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Butuh bantuan segera? Buka Bantuan Resmi
              </Link>
            </div>
          ) : null}
          <Button
            type="submit"
            className="min-h-11 w-fit"
            disabled={rescheduleMutation.isPending}
          >
            {rescheduleMutation.isPending
              ? "Menyimpan jadwal baru..."
              : "Simpan jadwal ulang"}
          </Button>
        </form>
      ) : null}

      {cancelOpen ? (
        <form
          className="flex flex-col gap-3 rounded-xl border border-border bg-muted/50 p-3.5"
          onSubmit={submitCancel}
          noValidate
        >
          <label
            htmlFor={`cancel-reason-${appointment.id}`}
            className="text-xs font-medium text-foreground"
          >
            Alasan pembatalan (opsional)
          </label>
          <Textarea
            id={`cancel-reason-${appointment.id}`}
            rows={2}
            maxLength={CANCEL_REASON_MAX_LENGTH}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
          />
          {cancelError ? (
            <FieldMessage invalid role="alert">
              {cancelError}
            </FieldMessage>
          ) : null}
          <Button
            type="submit"
            variant="outline"
            className="min-h-11 w-fit"
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending
              ? "Membatalkan..."
              : "Konfirmasi pembatalan"}
          </Button>
        </form>
      ) : null}
    </article>
  );
}

/**
 * `/konsultasi` directory and personal appointments (`WBS 5.8`, `D-038`, Issue #107).
 * Keeps the official referral above the consultant directory and opens each
 * consultant on `/konsultasi/[id]` for full bio + clear Free/Paid slot booking.
 */
export function KonsultasiWorkspace() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const [notice, setNotice] = React.useState<string | null>(null);

  const profile = useProfile(userId);
  const professionalsQuery = useProfessionals(userId, enabled);
  const appointmentsQuery = useAppointments(userId, enabled);

  const professionals = professionalsQuery.data ?? [];
  const allAppointments = appointmentsQuery.data ?? [];
  const actorProfileId = profile.data?.id ?? null;
  const roles = (profile.data?.roles ?? []).map((r) => r.toUpperCase());
  const hasUserRole = roles.includes("USER");
  const canCancelRole = hasUserRole || roles.includes("PROFESSIONAL");
  const canManageWorkspace =
    roles.includes("PROFESSIONAL") || roles.includes("ADMIN");
  const ownAppointments = allAppointments.filter(
    (item) => Boolean(actorProfileId) && item.userId === actorProfileId,
  );
  const managedCount = allAppointments.length - ownAppointments.length;

  if (session.loading || (enabled && profile.isPending)) {
    return <LoadingState label="Menyiapkan halaman konsultasi..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu untuk melihat daftar pendamping dan jadwal konsultasi."
      />
    );
  }

  if (profile.isError) {
    return (
      <ErrorState
        title="Akun gagal dimuat"
        description="Tidak bisa memastikan peran akun. Muat ulang halaman atau masuk kembali."
        onRetry={() => void profile.refetch()}
      />
    );
  }

  return (
    <SoftEntrance className="flex flex-col gap-6">
      <PageHeader
        title="Konsultasi & Rujukan"
        description="Pilih pendamping sesuai kebutuhanmu, bandingkan sesi perkenalan gratis maupun sesi lanjutan berbayar, atau hubungi layanan resmi."
      />

      <OfficialReferralBanner />

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-4 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      <section
        className="flex flex-col gap-4"
        aria-labelledby="direktori-pendamping-title"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="direktori-pendamping-title"
            className="text-lg font-semibold text-foreground"
          >
            Direktori Pendamping
          </h2>
          <p className="text-sm text-muted-foreground">
            Setiap pendamping menyediakan pilihan sesi perkenalan gratis dan sesi pendampingan berbayar di luar aplikasi Pulih.
          </p>
        </div>

        {professionalsQuery.isLoading ? (
          <LoadingState label="Memuat direktori pendamping..." rows={2} />
        ) : professionalsQuery.isError ? (
          <ErrorState
            title="Direktori gagal dimuat"
            description={consultationErrorMessage(professionalsQuery.error)}
            onRetry={() => void professionalsQuery.refetch()}
          />
        ) : professionals.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
            title="Belum ada pendamping tersedia"
            description="Untuk dukungan nyata saat ini, hubungi layanan resmi Healing119 melalui halaman Bantuan."
            action={
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/bantuan">Buka Bantuan Resmi</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid list-none grid-cols-1 gap-4 md:grid-cols-2">
            {professionals.map((prof) => {
              const portrait = consultationPortraitSrc(prof);
              const initial =
                Array.from(prof.displayName.trim())[0]?.toLocaleUpperCase("id") ?? "P";
              return (
                <li key={prof.id} className="min-w-0">
                  <article className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--card-shadow)] motion-safe:transition-[border-color,box-shadow] motion-safe:duration-200 hover:border-primary/40 hover:shadow-[var(--card-shadow-hover)] sm:p-5">
                    <div className="flex min-w-0 items-start gap-3.5">
                      {portrait ? (
                        <div className="relative size-18 shrink-0 overflow-hidden rounded-2xl bg-secondary ring-1 ring-border sm:size-20">
                          <Image
                            src={portrait}
                            alt={`Foto ${prof.displayName}`}
                            fill
                            sizes="(min-width: 640px) 80px, 72px"
                            className="object-cover object-top"
                          />
                        </div>
                      ) : (
                        <span
                          aria-hidden="true"
                          className="grid size-18 shrink-0 place-items-center rounded-2xl bg-primary text-xl font-semibold text-primary-foreground sm:size-20"
                        >
                          {initial}
                        </span>
                      )}
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <h3 className="text-base font-semibold leading-snug text-foreground">
                          {prof.displayName}
                        </h3>
                        <p className="text-xs font-semibold text-primary">
                          {professionalCategoryLabel(prof.category)}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span className="inline-flex rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                            Gratis
                          </span>
                          <span className="inline-flex rounded-full border border-warm-cta/25 bg-warm-cta/10 px-2 py-0.5 text-[11px] font-medium text-warm-cta">
                            Berbayar
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {prof.serviceScope}
                    </p>

                    {prof.specialties.length > 0 ? (
                      <ul className="flex list-none flex-wrap gap-1.5">
                        {prof.specialties.map((item) => (
                          <li key={item}>
                            <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                              {item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                      <span className="tabular-nums-idr text-xs font-medium text-muted-foreground">
                        {prof.openSlotCount > 0
                          ? `${prof.openSlotCount} jadwal tersedia`
                          : "Belum ada jadwal terbuka"}
                      </span>
                      <Button asChild variant="outline" className="min-h-11">
                        <Link href={`/konsultasi/${encodeURIComponent(prof.id)}`}>
                          <span>{hasUserRole ? "Lihat profil & jadwal" : "Lihat profil"}</span>
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}

        {!hasUserRole ? (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground"
            role="status"
          >
            <p>
              Akunmu tidak memiliki peran pengguna untuk mengajukan janji temu
              baru. Kamu tetap dapat melihat rujukan resmi dan direktori di atas.
            </p>
            {canManageWorkspace ? (
              <Button asChild variant="outline" className="min-h-11 shrink-0">
                <Link href="/professional">Buka Workspace Profesional</Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>

      <section
        id="janji-saya"
        className="flex scroll-mt-24 flex-col gap-4"
        aria-labelledby="janji-saya-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="janji-saya-title"
            className="text-lg font-semibold text-foreground"
          >
            Janji Temu Saya
          </h2>
          {managedCount > 0 && canManageWorkspace ? (
            <Link
              href="/professional"
              className="inline-flex min-h-11 items-center text-xs font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Kelola {managedCount} jadwal masuk di Workspace Profesional
            </Link>
          ) : null}
        </div>

        {appointmentsQuery.isLoading ? (
          <LoadingState label="Memuat daftar janji temu..." rows={2} />
        ) : appointmentsQuery.isError ? (
          <ErrorState
            title="Janji temu gagal dimuat"
            description={consultationErrorMessage(appointmentsQuery.error)}
            onRetry={() => void appointmentsQuery.refetch()}
          />
        ) : ownAppointments.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
            title="Belum ada janji temu pribadi"
            description="Buka profil pendamping di atas untuk memilih jadwal gratis atau berbayar, atau hubungi Bantuan Resmi."
          />
        ) : (
          <ul className="flex list-none flex-col gap-3">
            {ownAppointments.map((item) => (
              <li key={item.id} className="min-w-0">
                <AppointmentCard
                  appointment={item}
                  userId={userId}
                  canUserReschedule={hasUserRole}
                  canUserCancel={canCancelRole}
                  onNoticed={setNotice}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </SoftEntrance>
  );
}
