"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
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
  consultationPortraitSrc,
  professionalCategoryLabel,
  slotDurationMinutes,
  slotKindLabel,
  validateConsultationText,
  type AvailabilitySlotItem,
} from "./constants";
import {
  consultationErrorMessage,
  useCreateAppointment,
  useProfessionals,
} from "./consultation-api";
import { SlotPicker } from "./slot-picker";

export function KonsultasiDetailWorkspace({
  professionalId,
}: {
  professionalId: string;
}) {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const profile = useProfile(userId);
  const professionalsQuery = useProfessionals(userId, enabled);
  const createAppointment = useCreateAppointment(userId);

  const [selectedSlot, setSelectedSlot] = React.useState<AvailabilitySlotItem | null>(null);
  const [note, setNote] = React.useState("");
  const [clientError, setClientError] = React.useState<string | null>(null);
  const [bookedSlot, setBookedSlot] = React.useState<AvailabilitySlotItem | null>(null);

  const roles = (profile.data?.roles ?? []).map((r) => r.toUpperCase());
  const hasUserRole = roles.includes("USER");
  const canManageWorkspace =
    roles.includes("PROFESSIONAL") || roles.includes("ADMIN");

  if (session.loading || (enabled && (profile.isPending || professionalsQuery.isLoading))) {
    return <LoadingState label="Memuat profil pendamping..." rows={4} />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu untuk melihat profil pendamping dan memilih jadwal sesi."
      />
    );
  }

  if (profile.isError || professionalsQuery.isError) {
    return (
      <ErrorState
        title="Profil pendamping gagal dimuat"
        description={
          professionalsQuery.isError
            ? consultationErrorMessage(professionalsQuery.error)
            : "Tidak bisa memastikan peran akun. Muat ulang halaman atau masuk kembali."
        }
        onRetry={() => void Promise.all([profile.refetch(), professionalsQuery.refetch()])}
      />
    );
  }

  const prof = (professionalsQuery.data ?? []).find((item) => item.id === professionalId);
  if (!prof) {
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title="Pendamping tidak ditemukan"
          description="Profil pendamping ini tidak tersedia atau sudah tidak aktif."
        />
        <Button asChild variant="outline" className="min-h-11 w-fit">
          <Link href="/konsultasi">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Direktori Pendamping
          </Link>
        </Button>
      </div>
    );
  }

  const portrait = consultationPortraitSrc(prof);
  const initial = Array.from(prof.displayName.trim())[0]?.toLocaleUpperCase("id") ?? "P";
  const bookingError =
    clientError ??
    (createAppointment.isError
      ? consultationErrorMessage(createAppointment.error)
      : null);

  function handleBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasUserRole) {
      setClientError("Pengajuan janji temu hanya tersedia untuk akun pengguna.");
      return;
    }
    if (!selectedSlot) {
      setClientError("Pilih salah satu jadwal sesi gratis atau berbayar terlebih dahulu.");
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
    const chosen = selectedSlot;
    createAppointment.mutate(
      {
        slotId: chosen.id,
        ...(trimmed ? { note: trimmed } : {}),
      },
      {
        onSuccess: () => {
          setBookedSlot(chosen);
          setSelectedSlot(null);
          setNote("");
        },
      },
    );
  }

  return (
    <SoftEntrance className="flex flex-col gap-6">
      <div>
        <Button asChild variant="ghost" className="-ml-2 min-h-11">
          <Link href="/konsultasi">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Direktori Pendamping
          </Link>
        </Button>
      </div>

      <section
        className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-[var(--card-shadow)] sm:p-6"
        aria-labelledby="profil-pendamping-title"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
          {portrait ? (
            <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-secondary ring-1 ring-border sm:size-28">
              <Image
                src={portrait}
                alt={`Foto ${prof.displayName}`}
                fill
                sizes="(min-width: 640px) 112px, 96px"
                className="object-cover object-top"
              />
            </div>
          ) : (
            <span
              aria-hidden="true"
              className="grid size-24 shrink-0 place-items-center rounded-2xl bg-primary text-3xl font-semibold text-primary-foreground sm:size-28"
            >
              {initial}
            </span>
          )}

          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{professionalCategoryLabel(prof.category)}</Badge>
              <Badge variant="outline" className="tabular-nums-idr">
                {prof.openSlotCount > 0
                  ? `${prof.openSlotCount} jadwal tersedia`
                  : "Belum ada jadwal terbuka"}
              </Badge>
            </div>
            <h1
              id="profil-pendamping-title"
              className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              {prof.displayName}
            </h1>
            <p className="text-sm leading-relaxed text-foreground">
              {prof.serviceScope}
            </p>
            {prof.specialties.length > 0 ? (
              <ul className="flex list-none flex-wrap gap-1.5 pt-0.5">
                {prof.specialties.map((item) => (
                  <li key={item}>
                    <span className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        {prof.bio ? (
          <div className="border-t border-border pt-4">
            <h2 className="text-sm font-semibold text-foreground">
              Tentang pendamping & pendekatan sesi
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {prof.bio}
            </p>
          </div>
        ) : null}
      </section>

      {bookedSlot ? (
        <div
          className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-secondary/70 p-5"
          role="status"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                Permintaan jadwal tercatat
              </h2>
              <p className="text-sm text-muted-foreground">
                Jadwal {slotKindLabel(bookedSlot.kind).toLowerCase()} pada{" "}
                <span className="font-medium text-foreground">
                  {formatDateTimeId(bookedSlot.startsAt)}
                </span>{" "}
                bersama {prof.displayName} sudah diajukan.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="min-h-11">
              <Link href="/konsultasi#janji-saya">Lihat di Janji Temu Saya</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setBookedSlot(null)}
            >
              Pilih jadwal lain
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section
          className="flex min-w-0 flex-col gap-4"
          aria-labelledby="pilih-jadwal-title"
        >
          <div>
            <h2
              id="pilih-jadwal-title"
              className="text-lg font-semibold text-foreground"
            >
              Pilih jadwal sesi
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Bandingkan jadwal sesi perkenalan gratis dan sesi pendampingan berbayar sebelum mengajukan janji temu.
            </p>
          </div>

          <SlotPicker
            userId={userId}
            professionalId={prof.id}
            selectedSlotId={selectedSlot?.id ?? null}
            onSelectSlot={(slot) => {
              setSelectedSlot(slot);
              setClientError(null);
            }}
            readOnly={!hasUserRole}
          />
        </section>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          {hasUserRole ? (
            <form
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--card-shadow)]"
              onSubmit={handleBook}
              noValidate
            >
              <h2 className="text-base font-semibold text-foreground">
                Ringkasan pengajuan
              </h2>

              {selectedSlot ? (
                <div
                  className={cn(
                    "flex flex-col gap-2 rounded-xl border p-3.5 text-sm",
                    selectedSlot.kind === "FREE_INTRO"
                      ? "border-primary/25 bg-secondary/55"
                      : "border-warm-cta/25 bg-warm-cta/5",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      {selectedSlot.kind === "FREE_INTRO" ? (
                        <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                      ) : (
                        <Wallet className="size-3.5 text-warm-cta" aria-hidden="true" />
                      )}
                      {slotKindLabel(selectedSlot.kind)}
                    </span>
                    <span
                      className={cn(
                        "tabular-nums-idr rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        selectedSlot.kind === "FREE_INTRO"
                          ? "bg-primary text-primary-foreground"
                          : "bg-warm-cta text-warm-cta-foreground",
                      )}
                    >
                      {selectedSlot.kind === "FREE_INTRO"
                        ? "Gratis · Rp 0"
                        : selectedSlot.feeIdr
                          ? formatIdr(selectedSlot.feeIdr)
                          : "Berbayar"}
                    </span>
                  </div>
                  <p className="tabular-nums-idr flex items-center gap-1.5 font-medium text-foreground">
                    <Calendar className="size-4 text-primary" aria-hidden="true" />
                    {formatDateTimeId(selectedSlot.startsAt)}
                  </p>
                  <p className="tabular-nums-idr flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden="true" />
                    s.d. {formatDateTimeId(selectedSlot.endsAt)}
                    {slotDurationMinutes(selectedSlot.startsAt, selectedSlot.endsAt)
                      ? ` · ${slotDurationMinutes(selectedSlot.startsAt, selectedSlot.endsAt)} menit`
                      : ""}
                  </p>
                  {selectedSlot.kind === "PAID_EXTERNAL" ? (
                    <p className="border-t border-border/70 pt-2 text-xs text-muted-foreground">
                      Biaya sesi dibayarkan langsung ke pendamping di luar aplikasi Pulih.
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  Pilih salah satu slot <span className="font-semibold text-foreground">Gratis</span> atau{" "}
                  <span className="font-semibold text-foreground">Berbayar</span> di samping untuk melihat ringkasan jadwal.
                </div>
              )}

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
                  placeholder="Contoh: ingin membahas pemicu di malam hari atau rencana cicilan bulan ini."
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
                className="min-h-11 w-full"
                disabled={createAppointment.isPending}
              >
                {createAppointment.isPending
                  ? "Mengajukan janji..."
                  : "Ajukan janji temu"}
              </Button>

              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Pulih bukan layanan medis darurat. Untuk bantuan krisis gratis 24 jam, buka{" "}
                  <Link href="/bantuan" className="font-medium text-primary underline underline-offset-2">
                    Bantuan Resmi (Healing119)
                  </Link>
                  .
                </span>
              </p>
            </form>
          ) : (
            <div
              className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/60 p-5 text-sm text-muted-foreground"
              role="status"
            >
              <p>
                Akunmu tidak memiliki peran pengguna untuk mengajukan janji temu
                baru. Kamu tetap dapat melihat profil dan ketersediaan jadwal di samping.
              </p>
              {canManageWorkspace ? (
                <Button asChild variant="outline" className="min-h-11 w-fit">
                  <Link href="/professional">Buka Workspace Profesional</Link>
                </Button>
              ) : null}
            </div>
          )}
        </aside>
      </div>
    </SoftEntrance>
  );
}
