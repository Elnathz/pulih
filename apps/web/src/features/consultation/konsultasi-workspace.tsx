"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Textarea } from "@/components/ui/textarea";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { formatDateTimeId, formatIdr } from "@/lib/format";
import {
  APPOINTMENT_NOTE_MAX_LENGTH,
  CANCEL_REASON_MAX_LENGTH,
  appointmentStatusLabel,
  canCancelAppointment,
  canRescheduleAppointment,
  professionalCategoryLabel,
  slotKindLabel,
  validateConsultationText,
  type AppointmentItem,
  type AvailabilitySlotItem,
  type ProfessionalItem,
} from "./constants";
import {
  consultationErrorMessage,
  useAppointments,
  useCancelAppointment,
  useCreateAppointment,
  useProfessionalSlots,
  useProfessionals,
  useRescheduleAppointment,
} from "./consultation-api";
import { OfficialReferralBanner } from "./sandbox-notices";
import { SoftEntrance } from "@/components/shared/soft-entrance";

function SlotPicker({
  userId,
  professionalId,
  selectedSlotId,
  onSelectSlot,
  readOnly = false,
}: {
  userId: string | null;
  professionalId: string;
  selectedSlotId: string | null;
  onSelectSlot?: (slot: AvailabilitySlotItem) => void;
  readOnly?: boolean;
}) {
  const slotsQuery = useProfessionalSlots(userId, professionalId, Boolean(userId));

  if (slotsQuery.isLoading) {
    return <LoadingState label="Memuat jadwal tersedia..." rows={2} />;
  }

  if (slotsQuery.isError) {
    return (
      <ErrorState
        title="Jadwal gagal dimuat"
        description={consultationErrorMessage(slotsQuery.error)}
        onRetry={() => void slotsQuery.refetch()}
      />
    );
  }

  const openSlots = (slotsQuery.data ?? []).filter(
    (slot) => slot.status === "OPEN",
  );

  if (openSlots.length === 0) {
    return (
      <div
        className="flex flex-col gap-2 rounded-md border border-border bg-muted p-3 text-sm text-muted-foreground"
        role="status"
      >
        <p>
          Belum ada slot terbuka saat ini. Untuk bantuan profesional nyata tanpa
          menunggu, kamu bisa langsung membuka rujukan resmi.
        </p>
        <Link
          href="/bantuan"
          className="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Buka Bantuan Resmi
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {(["FREE_INTRO", "PAID_EXTERNAL"] as const).map((kind) => {
        const slots = openSlots.filter((slot) => slot.kind === kind);
        if (slots.length === 0) return null;
        const label = slotKindLabel(kind);
        const isFree = kind === "FREE_INTRO";
        return (
          <section key={kind} className="space-y-2" aria-label={label}>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-semibold text-primary">{label}</h4>
              <Badge variant={isFree ? "secondary" : "outline"}>
                {isFree ? "Gratis" : "Berbayar"}
              </Badge>
            </div>
            <ul className="flex list-none flex-col gap-2" aria-label={`Slot tersedia: ${label}`}>
      {slots.map((slot) => {
        const selected = selectedSlotId === slot.id;
        const content = (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="tabular-nums-idr flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{formatDateTimeId(slot.startsAt)}</span>
              <span className="text-xs font-normal text-muted-foreground">
                s.d. {formatDateTimeId(slot.endsAt)}
              </span>
            </span>
            <span className="tabular-nums-idr inline-flex items-center gap-1.5 text-xs font-medium">
              {slot.kind === "FREE_INTRO" ? (
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-secondary-foreground">
                  Gratis
                </span>
              ) : (
                <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-foreground">
                  {slot.feeIdr ? `${formatIdr(slot.feeIdr)} · tarif contoh` : "Tarif belum tersedia"}
                </span>
              )}
            </span>
          </div>
        );
        return (
          <li key={slot.id} className="min-w-0">
            {readOnly ? (
              <div className="flex min-h-11 w-full flex-col gap-1 rounded-md border border-border bg-background px-3.5 py-2.5 text-left">
                {content}
              </div>
            ) : (
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectSlot?.(slot)}
                className={
                  selected
                    ? "flex min-h-11 w-full flex-col gap-1 rounded-md border-2 border-primary bg-secondary px-3.5 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    : "flex min-h-11 w-full flex-col gap-1 rounded-md border border-border bg-background px-3.5 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                }
              >
                {content}
              </button>
            )}
          </li>
        );
      })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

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
    <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {appointment.professional.displayName}
            </h3>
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
        <span className="tabular-nums-idr text-xs text-muted-foreground">
          {slotKindLabel(appointment.slot.kind)}
          {appointment.slot.kind === "FREE_INTRO"
            ? " · Gratis"
            : appointment.slot.feeIdr
              ? ` · ${formatIdr(appointment.slot.feeIdr)}`
              : ""}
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
          className="flex flex-col gap-3 rounded-md border border-border bg-muted p-3"
          onSubmit={submitReschedule}
          noValidate
        >
          <p className="text-sm font-medium text-foreground">
            Pilih slot pengganti
          </p>
          <SlotPicker
            userId={userId}
            professionalId={appointment.professional.id}
            selectedSlotId={newSlotId}
            onSelectSlot={(slot) => {
              setNewSlotId(slot.id);
              setRescheduleClientError(null);
            }}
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
          className="flex flex-col gap-3 rounded-md border border-border bg-muted p-3"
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
 * `/konsultasi` workspace (`WBS 5.8`, `D-038`, Issue #107).
 * Keeps the official referral above the scheduling directory.
 */
export function KonsultasiWorkspace() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const [selectedProf, setSelectedProf] =
    React.useState<ProfessionalItem | null>(null);
  const [selectedSlotId, setSelectedSlotId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [clientError, setClientError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const profile = useProfile(userId);
  const professionalsQuery = useProfessionals(userId, enabled);
  const appointmentsQuery = useAppointments(userId, enabled);
  const createAppointment = useCreateAppointment(userId);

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

  function handleBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasUserRole) {
      setClientError("Pengajuan janji temu hanya tersedia untuk akun pengguna.");
      return;
    }
    if (!selectedSlotId) {
      setClientError("Pilih salah satu slot jadwal terlebih dahulu.");
      return;
    }
    const noteErr = validateConsultationText(
      note,
      APPOINTMENT_NOTE_MAX_LENGTH,
      "Catatan",
    );
    if (noteErr) {
      setClientError(noteErr);
      return;
    }
    setClientError(null);
    const trimmed = note.trim();
    createAppointment.mutate(
      {
        slotId: selectedSlotId,
        ...(trimmed ? { note: trimmed } : {}),
      },
      {
        onSuccess: () => {
          setSelectedSlotId(null);
          setNote("");
          setSelectedProf(null);
          setNotice(
            "Permintaan jadwal tercatat. Pantau statusnya di Janji Temu Saya.",
          );
        },
      },
    );
  }

  if (session.loading || (enabled && profile.isPending)) {
    return <LoadingState label="Menyiapkan halaman konsultasi..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu untuk melihat topik dan jadwal pendampingan."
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

  const bookingError =
    clientError ??
    (createAppointment.isError
      ? consultationErrorMessage(createAppointment.error)
      : null);

  return (
    <SoftEntrance className="flex flex-col gap-6">
      <PageHeader
        title="Konsultasi & Rujukan"
        description="Lihat topik pendampingan, jadwal yang tersedia, dan jalur bantuan resmi."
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
        <h2
          id="direktori-pendamping-title"
          className="text-lg font-semibold text-foreground"
        >
          Direktori Pendamping
        </h2>
        <p className="border-l-2 border-primary/35 pl-3 text-sm text-muted-foreground">
          Jadwal dan tarif di bawah untuk contoh pemesanan. Pengajuan tidak menghasilkan sesi atau tagihan.
        </p>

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
              const selected = selectedProf?.id === prof.id;
              const photo = !prof.demoOnly ? null
                : prof.category === "FINANCIAL_ADVISOR" ? "keuangan"
                : prof.id === "f0600001-0000-4000-8000-000000000001" ? "kebiasaan" : "rutinitas";
              return (
                <li key={prof.id} className="min-w-0">
                  <article className="flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-4 motion-safe:transition-[border-color,box-shadow] motion-safe:duration-200 hover:border-primary/40 hover:shadow-md sm:p-5">
                    <div className="flex min-w-0 items-start gap-3">
                      {photo && (
                        <figure className="shrink-0">
                          <div className="relative size-16 overflow-hidden rounded-xl bg-secondary sm:size-20">
                            <Image src={`/illustrations/konsultasi-portrait-${photo}.webp`} alt="" fill sizes="(min-width: 640px) 80px, 64px" className="object-cover object-top" />
                          </div>
                          <figcaption className="mt-1 text-center text-[0.625rem] text-muted-foreground">Foto ilustrasi</figcaption>
                        </figure>
                      )}
                      <div className="flex min-w-0 flex-col gap-1">
                        <h3 className="text-base font-semibold leading-snug text-foreground">
                          {prof.displayName}
                        </h3>
                        <p className="text-xs font-medium text-primary">
                          {professionalCategoryLabel(prof.category)}
                        </p>
                      </div>
                    </div>
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {prof.serviceScope}
                    </p>

                    {prof.specialties.length > 0 ? (
                      <ul className="flex list-none flex-wrap gap-1.5">
                        {prof.specialties.map((item) => (
                          <li key={item}>
                            <span className="inline-flex rounded-sm bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                              {item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <span className="tabular-nums-idr text-xs font-medium text-muted-foreground">
                        {prof.openSlotCount > 0
                          ? `${prof.openSlotCount} slot terbuka`
                          : "Belum ada slot terbuka"}
                      </span>
                      <Button
                        type="button"
                        variant={selected ? "default" : "outline"}
                        className="min-h-11"
                        aria-pressed={selected}
                        onClick={() => {
                          setSelectedProf(selected ? null : prof);
                          setSelectedSlotId(null);
                          setClientError(null);
                        }}
                      >
                        {selected
                          ? "Tutup jadwal"
                          : hasUserRole
                            ? "Lihat & pilih slot"
                            : "Lihat jadwal"}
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
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted p-4 text-sm text-muted-foreground"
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

        {selectedProf && hasUserRole ? (
          <form
            className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
            onSubmit={handleBook}
            noValidate
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                Ajukan jadwal dengan {selectedProf.displayName}
              </h3>
            </div>

            <SlotPicker
              userId={userId}
              professionalId={selectedProf.id}
              selectedSlotId={selectedSlotId}
              onSelectSlot={(slot) => {
                setSelectedSlotId(slot.id);
                setClientError(null);
              }}
            />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="consultation-booking-note"
                className="text-sm font-medium text-foreground"
              >
                Catatan singkat topik (opsional, maksimal 500 karakter)
              </label>
              <Textarea
                id="consultation-booking-note"
                rows={3}
                maxLength={APPOINTMENT_NOTE_MAX_LENGTH}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Jangan tulis data pribadi sensitif di sini."
              />
            </div>

            {bookingError ? (
              <div className="flex flex-col gap-1">
                <FieldMessage invalid role="alert">
                  {bookingError}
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
              disabled={createAppointment.isPending}
            >
              {createAppointment.isPending
                ? "Mengajukan janji..."
                : "Ajukan janji temu"}
            </Button>
          </form>
        ) : selectedProf ? (
          <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                Jadwal tersedia — {selectedProf.displayName}
              </h3>
            </div>
            <SlotPicker
              userId={userId}
              professionalId={selectedProf.id}
              selectedSlotId={null}
              readOnly
            />
          </div>
        ) : null}
      </section>

      <section
        className="flex flex-col gap-4"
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
            description="Pilih salah satu jadwal di atas atau buka Bantuan Resmi untuk mendapat dukungan."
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
