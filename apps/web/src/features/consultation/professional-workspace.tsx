"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Plus, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { formatIdr } from "@/lib/format";
import {
  CANCEL_REASON_MAX_LENGTH,
  NON_CLINICAL_FALLBACK_NOTICE,
  SLOT_MAX_MINUTES,
  SLOT_MIN_MINUTES,
  appointmentStatusLabel,
  canCancelAppointment,
  canCompleteAppointment,
  canConfirmAppointment,
  validateConsultationText,
  type AppointmentItem,
  type AvailabilitySlotKind,
} from "./constants";
import {
  consultationErrorMessage,
  useAppointments,
  useCancelAppointment,
  useCompleteAppointment,
  useConfirmAppointment,
  useCreateProfessionalSlot,
  useProfessionals,
} from "./consultation-api";

const scheduleFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

function CancelIncomingForm({
  appointmentId,
  userId,
  onSuccess,
}: {
  appointmentId: string;
  userId: string | null;
  onSuccess: () => void;
}) {
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelClientError, setCancelClientError] = React.useState<
    string | null
  >(null);
  const cancelMutation = useCancelAppointment(userId);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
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
        appointmentId,
        body: trimmed ? { reason: trimmed } : {},
      },
      {
        onSuccess: () => {
          onSuccess();
        },
      },
    );
  }

  const cancelError =
    cancelClientError ??
    (cancelMutation.isError
      ? consultationErrorMessage(cancelMutation.error)
      : null);

  return (
    <form
      className="flex flex-col gap-2 rounded-md border border-border bg-muted p-3"
      onSubmit={handleSubmit}
      noValidate
    >
      <label
        htmlFor={`prof-cancel-${appointmentId}`}
        className="text-xs font-medium text-foreground"
      >
        Alasan pembatalan (opsional)
      </label>
      <Textarea
        id={`prof-cancel-${appointmentId}`}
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
  );
}

function IncomingAppointmentCard({
  item,
  userId,
  canCancelByRole,
  isCancelling,
  onToggleCancel,
  onNoticed,
}: {
  item: AppointmentItem;
  userId: string | null;
  canCancelByRole: boolean;
  isCancelling: boolean;
  onToggleCancel: (appointmentId: string | null) => void;
  onNoticed: (message: string) => void;
}) {
  const confirmMutation = useConfirmAppointment(userId);
  const completeMutation = useCompleteAppointment(userId);

  const canConfirm = canConfirmAppointment(item.status);
  const canComplete = canCompleteAppointment(item.status);
  const canCancel = canCancelByRole && canCancelAppointment(item.status);

  const actionError = confirmMutation.isError
    ? consultationErrorMessage(confirmMutation.error)
    : completeMutation.isError
      ? consultationErrorMessage(completeMutation.error)
      : null;

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {item.professional.displayName}
            </h3>
            {item.demoOnly ? (
              <Badge variant="outline">Tanpa pertemuan nyata</Badge>
            ) : null}
          </div>
          <p className="text-sm text-foreground">
            {scheduleFormatter.formatRange(new Date(item.slot.startsAt), new Date(item.slot.endsAt))}{" "}
            <span className="text-xs text-muted-foreground">(WIB)</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {item.slot.kind === "FREE_INTRO" ? "Sesi perkenalan" : "Biaya di luar Pulih"}
            {item.slot.kind === "PAID_EXTERNAL" && item.slot.feeIdr
              ? ` · Perkiraan eksternal ${formatIdr(item.slot.feeIdr)}`
              : ""}
          </p>
        </div>
        <Badge variant="secondary">{appointmentStatusLabel(item.status)}</Badge>
      </div>

      {item.note ? (
        <p className="break-words rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">
          Catatan pengguna: {item.note}
        </p>
      ) : null}

      {actionError ? (
        <FieldMessage invalid role="alert">
          {actionError}
        </FieldMessage>
      ) : null}

      {canConfirm || canComplete || canCancel ? (
        <div className="flex flex-wrap gap-2">
          {canConfirm ? (
            <Button
              type="button"
              className="min-h-11"
              disabled={confirmMutation.isPending}
              onClick={() => {
                completeMutation.reset();
                confirmMutation.mutate(item.id, {
                  onSuccess: () => onNoticed("Janji temu dikonfirmasi."),
                });
              }}
            >
              Konfirmasi jadwal
            </Button>
          ) : null}
          {canComplete ? (
            <Button
              type="button"
              className="min-h-11"
              disabled={completeMutation.isPending}
              onClick={() => {
                confirmMutation.reset();
                completeMutation.mutate(item.id, {
                  onSuccess: () => onNoticed("Janji temu ditandai selesai."),
                });
              }}
            >
              Tandai selesai
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              aria-expanded={isCancelling}
              onClick={() => onToggleCancel(isCancelling ? null : item.id)}
            >
              {isCancelling ? "Tutup" : "Batalkan"}
            </Button>
          ) : null}
        </div>
      ) : null}

      {isCancelling && canCancel ? (
        <CancelIncomingForm
          appointmentId={item.id}
          userId={userId}
          onSuccess={() => {
            onToggleCancel(null);
            onNoticed("Janji temu dibatalkan.");
          }}
        />
      ) : null}
    </article>
  );
}

/**
 * `/professional` workspace (`WBS 5.8`, `D-038`, Issue #107).
 * Allows `PROFESSIONAL` or `ADMIN` Sandbox accounts to add slots and
 * manage incoming appointments within backend RBAC boundaries.
 */
export function ProfessionalWorkspace() {
  const session = useSession();
  const userId = session.userId;
  const profile = useProfile(userId);
  const actorProfileId = profile.data?.id ?? null;
  const roles = (profile.data?.roles ?? []).map((r) => r.toUpperCase());
  const isProfessional = roles.includes("PROFESSIONAL");
  const isAdmin = roles.includes("ADMIN");
  const allowed =
    session.status === "masuk" &&
    Boolean(userId) &&
    !profile.isPending &&
    !profile.isError &&
    (isProfessional || isAdmin);

  const [notice, setNotice] = React.useState<string | null>(null);
  const [professionalId, setProfessionalId] = React.useState("");
  const [startsAtLocal, setStartsAtLocal] = React.useState("");
  const [endsAtLocal, setEndsAtLocal] = React.useState("");
  const [kind, setKind] = React.useState<AvailabilitySlotKind>("FREE_INTRO");
  const [feeIdr, setFeeIdr] = React.useState("0");
  const [slotClientError, setSlotClientError] = React.useState<string | null>(
    null,
  );
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);

  const professionalsQuery = useProfessionals(userId, allowed && isAdmin);
  const appointmentsQuery = useAppointments(userId, allowed);
  const createSlot = useCreateProfessionalSlot(userId);

  const professionals = professionalsQuery.data ?? [];
  const allAppointments = appointmentsQuery.data ?? [];
  const incomingAppointments = allAppointments.filter(
    (item) => !actorProfileId || item.userId !== actorProfileId,
  );
  const ownBookingCount = allAppointments.length - incomingAppointments.length;
  const effectiveProfessionalId =
    professionalId || professionals[0]?.id || "";

  function handleCreateSlot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isAdmin && !effectiveProfessionalId) {
      setSlotClientError("Pilih profil profesional terlebih dahulu.");
      return;
    }
    const startDate = new Date(startsAtLocal);
    const endDate = new Date(endsAtLocal);
    if (
      !startsAtLocal ||
      !endsAtLocal ||
      !Number.isFinite(startDate.getTime()) ||
      !Number.isFinite(endDate.getTime())
    ) {
      setSlotClientError("Isi waktu mulai dan selesai dengan lengkap.");
      return;
    }
    if (startDate.getTime() <= Date.now()) {
      setSlotClientError("Waktu mulai slot harus berada di masa depan.");
      return;
    }
    const diffMinutes = (endDate.getTime() - startDate.getTime()) / 60_000;
    if (diffMinutes < SLOT_MIN_MINUTES || diffMinutes > SLOT_MAX_MINUTES) {
      setSlotClientError(
        `Durasi slot harus antara ${SLOT_MIN_MINUTES} sampai ${SLOT_MAX_MINUTES} menit.`,
      );
      return;
    }
    const normalizedFee = kind === "FREE_INTRO" ? "0" : feeIdr.trim() || "0";
    if (!/^(?:0|[1-9]\d{0,11})$/.test(normalizedFee)) {
      setSlotClientError("Masukkan perkiraan biaya dalam rupiah tanpa desimal.");
      return;
    }

    setSlotClientError(null);
    createSlot.mutate(
      {
        ...(isAdmin ? { professionalId: effectiveProfessionalId } : {}),
        startsAt: startDate.toISOString(),
        endsAt: endDate.toISOString(),
        kind,
        feeIdr: normalizedFee,
      },
      {
        onSuccess: () => {
          setStartsAtLocal("");
          setEndsAtLocal("");
          setFeeIdr("0");
          setNotice("Slot ketersediaan baru berhasil ditambahkan.");
        },
      },
    );
  }

  if (
    session.loading ||
    (session.status === "masuk" && Boolean(userId) && profile.isPending)
  ) {
    return <LoadingState label="Menyiapkan workspace profesional..." />;
  }

  if (session.status !== "masuk" || !userId) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk sebagai profesional atau admin untuk mengelola jadwal."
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

  if (!allowed) {
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title="Akses workspace profesional belum tersedia"
          description="Jadwal ini dikelola oleh profesional dan admin. Untuk memilih jadwal sebagai pengguna, buka Konsultasi."
        />
        <Button asChild variant="outline" className="min-h-11 self-start">
          <Link href="/konsultasi">Buka Konsultasi</Link>
        </Button>
      </div>
    );
  }

  const slotError =
    slotClientError ??
    (createSlot.isError ? consultationErrorMessage(createSlot.error) : null);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="relative isolate rounded-xl border border-primary/20 bg-secondary/65 p-4 sm:p-6 lg:pr-48">
        <PageHeader
          title="Workspace Profesional"
          description="Lihat permintaan jadwal dan atur waktu yang tersedia."
          className="border-0 pb-0 xl:items-center"
          actions={(
            <Button asChild>
              <a href="#tambah-ketersediaan"><Plus className="size-4" aria-hidden="true" />Tambah waktu tersedia</a>
            </Button>
          )}
        />
        <SoftEntrance className="pointer-events-none absolute right-6 top-1/2 hidden w-36 -translate-y-1/2 lg:block">
          <Image src="/illustrations/professional-calendar.webp" alt="" width={384} height={256} sizes="144px" loading="eager" />
        </SoftEntrance>
      </header>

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

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.68fr)]">
        <section
          className="flex min-w-0 flex-col gap-4"
          aria-labelledby="daftar-jadwal-masuk-title"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="daftar-jadwal-masuk-title"
              className="text-lg font-semibold text-foreground"
            >
              Jadwal masuk
            </h2>
            {ownBookingCount > 0 ? (
              <Link
                href="/konsultasi"
                className="inline-flex min-h-11 items-center text-xs font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Lihat {ownBookingCount} janji temu pribadimu di Konsultasi
              </Link>
            ) : null}
          </div>

          {appointmentsQuery.isLoading ? (
            <LoadingState label="Memuat jadwal masuk..." rows={2} />
          ) : appointmentsQuery.isError ? (
            <ErrorState
              title="Jadwal masuk gagal dimuat"
              description={consultationErrorMessage(appointmentsQuery.error)}
              onRetry={() => void appointmentsQuery.refetch()}
            />
          ) : incomingAppointments.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
              title="Belum ada permintaan janji masuk"
              description="Tambahkan waktu tersedia untuk menampilkan pilihan jadwal."
              action={
                <Button asChild variant="outline" className="min-h-11">
                  <Link href="/konsultasi">Lihat halaman Konsultasi</Link>
                </Button>
              }
            />
          ) : (
            <ul className="flex list-none flex-col gap-3">
              {incomingAppointments.map((item) => {
                const canCancelByRole =
                  isProfessional && (!isAdmin || !item.demoOnly);
                return (
                  <li key={item.id} className="min-w-0">
                    <IncomingAppointmentCard
                      item={item}
                      userId={userId}
                      canCancelByRole={canCancelByRole}
                      isCancelling={cancellingId === item.id}
                      onToggleCancel={(nextId) => setCancellingId(nextId)}
                      onNoticed={setNotice}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          id="tambah-ketersediaan"
          tabIndex={-1}
          className="flex min-w-0 scroll-mt-24 flex-col gap-4 rounded-xl border border-border bg-card p-4 focus-visible:outline-2 focus-visible:outline-ring sm:p-5"
          aria-labelledby="tambah-slot-title"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="tambah-slot-title"
              className="text-lg font-semibold text-foreground"
            >
              Tambah slot ketersediaan
            </h2>
            <p className="text-xs text-muted-foreground">
              Gunakan waktu di perangkatmu. Jadwal yang tersimpan ditampilkan dalam WIB.
            </p>
          </div>

          <form
            className="flex flex-col gap-3"
            onSubmit={handleCreateSlot}
            noValidate
          >
            {isAdmin ? (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-professional"
                  className="text-sm font-medium text-foreground"
                >
                  Profil profesional
                </label>
                <Select
                  id="slot-professional"
                  value={effectiveProfessionalId}
                  onChange={(event) => setProfessionalId(event.target.value)}
                >
                  {professionals.map((prof) => (
                    <option key={prof.id} value={prof.id}>
                      {prof.displayName}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-starts-at"
                  className="text-sm font-medium text-foreground"
                >
                  Waktu mulai
                </label>
                <Input
                  id="slot-starts-at"
                  type="datetime-local"
                  value={startsAtLocal}
                  onChange={(event) => setStartsAtLocal(event.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-ends-at"
                  className="text-sm font-medium text-foreground"
                >
                  Waktu selesai
                </label>
                <Input
                  id="slot-ends-at"
                  type="datetime-local"
                  value={endsAtLocal}
                  onChange={(event) => setEndsAtLocal(event.target.value)}
                />
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-kind"
                  className="text-sm font-medium text-foreground"
                >
                  Jenis sesi
                </label>
                <Select
                  id="slot-kind"
                  value={kind}
                  onChange={(event) =>
                    setKind(event.target.value as AvailabilitySlotKind)
                  }
                >
                  <option value="FREE_INTRO">Sesi perkenalan</option>
                  <option value="PAID_EXTERNAL">
                    Biaya di luar Pulih, tanpa transaksi di aplikasi
                  </option>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-fee"
                  className="text-sm font-medium text-foreground"
                >
                  Perkiraan biaya di luar Pulih (rupiah)
                </label>
                <Input
                  id="slot-fee"
                  inputMode="numeric"
                  value={kind === "FREE_INTRO" ? "0" : feeIdr}
                  disabled={kind === "FREE_INTRO"}
                  onChange={(event) => setFeeIdr(event.target.value)}
                />
              </div>
            </div>

            {slotError ? (
              <FieldMessage invalid role="alert">
                {slotError}
              </FieldMessage>
            ) : null}

            <Button
              type="submit"
              className="min-h-11 w-fit"
              disabled={createSlot.isPending}
            >
              {createSlot.isPending ? "Menyimpan slot..." : "Tambah slot"}
            </Button>
          </form>
        </section>
      </div>

      <aside className="flex gap-2 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="space-y-1">
          <p>Jadwal latihan tidak menghasilkan pertemuan atau pembayaran nyata.</p>
          <p>{incomingAppointments[0]?.nonClinicalNotice ?? allAppointments[0]?.nonClinicalNotice ?? NON_CLINICAL_FALLBACK_NOTICE}</p>
        </div>
      </aside>
    </div>
  );
}
