"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/features/auth/use-session";
import { formatDateTimeId, formatIdr } from "@/lib/format";
import {
  CANCEL_REASON_MAX_LENGTH,
  SLOT_MAX_MINUTES,
  SLOT_MIN_MINUTES,
  appointmentStatusLabel,
  canCancelAppointment,
  canCompleteAppointment,
  canConfirmAppointment,
  slotKindLabel,
  validateConsultationText,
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
import { SandboxModeBanner } from "./sandbox-notices";

/**
 * `/professional` workspace (`WBS 5.8`, `D-038`, Issue #107).
 * Allows `PROFESSIONAL` or `ADMIN` Sandbox accounts to add slots and
 * confirm, complete, or cancel incoming appointments.
 */
export function ProfessionalWorkspace() {
  const session = useSession();
  const userId = session.userId;
  const roles = session.profile?.roles ?? [];
  const isProfessional = roles.includes("PROFESSIONAL");
  const isAdmin = roles.includes("ADMIN");
  const allowed = session.status === "masuk" && Boolean(userId) && (isProfessional || isAdmin);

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
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelError, setCancelError] = React.useState<string | null>(null);

  const professionalsQuery = useProfessionals(userId, allowed && isAdmin);
  const appointmentsQuery = useAppointments(userId, allowed);
  const createSlot = useCreateProfessionalSlot(userId);
  const confirmAppointment = useConfirmAppointment(userId);
  const completeAppointment = useCompleteAppointment(userId);
  const cancelAppointment = useCancelAppointment(userId);

  const professionals = professionalsQuery.data ?? [];
  const appointments = appointmentsQuery.data ?? [];
  const effectiveProfessionalId =
    professionalId || professionals[0]?.id || "";

  function handleCreateSlot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isAdmin && !effectiveProfessionalId) {
      setSlotClientError("Pilih profil profesional Sandbox terlebih dahulu.");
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
      setSlotClientError("Tarif indikatif harus berupa bilangan bulat IDR.");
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

  function handleCancelSubmit(
    event: React.FormEvent<HTMLFormElement>,
    appointmentId: string,
  ) {
    event.preventDefault();
    const err = validateConsultationText(
      cancelReason,
      CANCEL_REASON_MAX_LENGTH,
      "Alasan pembatalan",
    );
    if (err) {
      setCancelError(err);
      return;
    }
    setCancelError(null);
    const trimmed = cancelReason.trim();
    cancelAppointment.mutate(
      {
        appointmentId,
        body: trimmed ? { reason: trimmed } : {},
      },
      {
        onSuccess: () => {
          setCancellingId(null);
          setCancelReason("");
          setNotice("Janji temu dibatalkan.");
        },
      },
    );
  }

  if (session.loading) {
    return <LoadingState label="Menyiapkan workspace profesional..." />;
  }

  if (session.status !== "masuk" || !userId) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akun Profesional atau Admin Sandbox untuk mengelola jadwal."
      />
    );
  }

  if (!allowed) {
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title="Akses workspace profesional belum tersedia"
          description="Halaman ini khusus akun ber-role Profesional atau Admin Sandbox. Untuk menjadwalkan sesi sebagai pengguna, buka halaman Konsultasi."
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
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Workspace Profesional
          </h1>
          <Badge variant="secondary">Mode Sandbox</Badge>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Kelola slot ketersediaan dan konfirmasi janji temu simulasi tanpa
          pemrosesan pembayaran di aplikasi.
        </p>
      </header>

      <SandboxModeBanner
        sandboxNotice={appointments[0]?.sandboxNotice}
        nonClinicalNotice={appointments[0]?.nonClinicalNotice}
      />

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
        className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
        aria-labelledby="tambah-slot-title"
      >
        <h2
          id="tambah-slot-title"
          className="text-lg font-semibold text-foreground"
        >
          Tambah slot ketersediaan
        </h2>

        <form className="flex flex-col gap-3" onSubmit={handleCreateSlot} noValidate>
          {isAdmin ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="slot-professional"
                className="text-sm font-medium text-foreground"
              >
                Profil Sandbox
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                <option value="FREE_INTRO">Sesi perkenalan (simulasi)</option>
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
                Perkiraan biaya eksternal (IDR)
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

      <section
        className="flex flex-col gap-4"
        aria-labelledby="daftar-jadwal-masuk-title"
      >
        <h2
          id="daftar-jadwal-masuk-title"
          className="text-lg font-semibold text-foreground"
        >
          Daftar jadwal masuk
        </h2>

        {appointmentsQuery.isLoading ? (
          <LoadingState label="Memuat jadwal masuk..." rows={2} />
        ) : appointmentsQuery.isError ? (
          <ErrorState
            title="Jadwal masuk gagal dimuat"
            description={consultationErrorMessage(appointmentsQuery.error)}
            onRetry={() => void appointmentsQuery.refetch()}
          />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
            title="Belum ada permintaan janji"
            description="Tambahkan slot di atas supaya pengguna uji dapat mengajukan janji temu Sandbox."
            action={
              <Button asChild variant="outline" className="min-h-11">
                <Link href="/konsultasi">Lihat halaman Konsultasi</Link>
              </Button>
            }
          />
        ) : (
          <ul className="flex list-none flex-col gap-3">
            {appointments.map((item) => {
              const canConfirm = canConfirmAppointment(item.status);
              const canComplete = canCompleteAppointment(item.status);
              const canCancel = canCancelAppointment(item.status);
              const isCancelling = cancellingId === item.id;
              return (
                <li key={item.id} className="min-w-0">
                  <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-foreground">
                            {item.professional.displayName}
                          </h3>
                          {item.demoOnly ? (
                            <Badge variant="outline">Mode Sandbox</Badge>
                          ) : null}
                        </div>
                        <p className="text-sm text-foreground">
                          {formatDateTimeId(item.slot.startsAt)} s.d.{" "}
                          {formatDateTimeId(item.slot.endsAt)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {slotKindLabel(item.slot.kind)}
                          {item.slot.kind === "PAID_EXTERNAL" && item.slot.feeIdr
                            ? ` · Perkiraan eksternal ${formatIdr(item.slot.feeIdr)}`
                            : ""}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {appointmentStatusLabel(item.status)}
                      </Badge>
                    </div>

                    {item.note ? (
                      <p className="break-words rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground">
                        Catatan pengguna: {item.note}
                      </p>
                    ) : null}

                    {confirmAppointment.isError ? (
                      <FieldMessage invalid role="alert">
                        {consultationErrorMessage(confirmAppointment.error)}
                      </FieldMessage>
                    ) : null}
                    {completeAppointment.isError ? (
                      <FieldMessage invalid role="alert">
                        {consultationErrorMessage(completeAppointment.error)}
                      </FieldMessage>
                    ) : null}

                    {canConfirm || canComplete || canCancel ? (
                      <div className="flex flex-wrap gap-2">
                        {canConfirm ? (
                          <Button
                            type="button"
                            className="min-h-11"
                            disabled={confirmAppointment.isPending}
                            onClick={() =>
                              confirmAppointment.mutate(item.id, {
                                onSuccess: () =>
                                  setNotice("Janji temu dikonfirmasi."),
                              })
                            }
                          >
                            Konfirmasi jadwal
                          </Button>
                        ) : null}
                        {canComplete ? (
                          <Button
                            type="button"
                            className="min-h-11"
                            disabled={completeAppointment.isPending}
                            onClick={() =>
                              completeAppointment.mutate(item.id, {
                                onSuccess: () =>
                                  setNotice("Janji temu ditandai selesai."),
                              })
                            }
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
                            onClick={() =>
                              setCancellingId(isCancelling ? null : item.id)
                            }
                          >
                            {isCancelling ? "Tutup" : "Batalkan"}
                          </Button>
                        ) : null}
                      </div>
                    ) : null}

                    {isCancelling ? (
                      <form
                        className="flex flex-col gap-2 rounded-md border border-border bg-muted p-3"
                        onSubmit={(event) => handleCancelSubmit(event, item.id)}
                        noValidate
                      >
                        <label
                          htmlFor={`prof-cancel-${item.id}`}
                          className="text-xs font-medium text-foreground"
                        >
                          Alasan pembatalan (opsional)
                        </label>
                        <Textarea
                          id={`prof-cancel-${item.id}`}
                          rows={2}
                          maxLength={CANCEL_REASON_MAX_LENGTH}
                          value={cancelReason}
                          onChange={(event) =>
                            setCancelReason(event.target.value)
                          }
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
                          disabled={cancelAppointment.isPending}
                        >
                          {cancelAppointment.isPending
                            ? "Membatalkan..."
                            : "Konfirmasi pembatalan"}
                        </Button>
                      </form>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
