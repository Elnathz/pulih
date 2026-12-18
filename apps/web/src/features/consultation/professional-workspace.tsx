"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Plus,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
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
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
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
  type ProfessionalCategory,
} from "./constants";
import {
  consultationErrorMessage,
  useAppointments,
  useCancelAppointment,
  useCompleteAppointment,
  useConfirmAppointment,
  useCreateProfessionalSlot,
  useProfessionalSlots,
  useProfessionals,
} from "./consultation-api";
type WorkspaceTab = "jadwal" | "slots";
type StatusFilter = "ALL" | "REQUESTED" | "CONFIRMED" | "COMPLETED";

const WORKSPACE_TABS: readonly TabItem[] = [
  { id: "jadwal", label: "Jadwal masuk" },
  { id: "slots", label: "Slot ketersediaan" },
];

function cleanProfessionalName(name: string): string {
  return name.replace(/\s*\(Sandbox\)\s*/gi, " ").trim();
}

function cleanCategoryLabel(category: ProfessionalCategory): string {
  const labels: Record<ProfessionalCategory, string> = {
    PSYCHOLOGIST: "Psikolog",
    COUNSELOR: "Konselor",
    FINANCIAL_ADVISOR: "Pendamping Keuangan",
  };
  return labels[category];
}

function cleanSlotKindLabel(kind: AvailabilitySlotKind): string {
  return kind === "FREE_INTRO"
    ? "Sesi perkenalan gratis"
    : "Biaya di luar Pulih, tanpa transaksi di aplikasi";
}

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
      className="flex flex-col gap-2 rounded-xl border border-border bg-muted/60 p-3.5"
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
        className="min-h-11 w-fit rounded-xl"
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
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_12px_26px_-14px_rgba(24,71,53,0.14)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-display text-base font-bold text-foreground">
            {cleanProfessionalName(item.professional.displayName)}
          </h3>
          <p className="text-sm font-medium text-foreground">
            {scheduleFormatter.formatRange(
              new Date(item.slot.startsAt),
              new Date(item.slot.endsAt),
            )}{" "}
            <span className="text-xs font-normal text-muted-foreground">(WIB)</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {cleanSlotKindLabel(item.slot.kind)}
            {item.slot.kind === "PAID_EXTERNAL" && item.slot.feeIdr
              ? ` · Perkiraan eksternal ${formatIdr(item.slot.feeIdr)}`
              : ""}
          </p>
        </div>
        <Badge
          variant="secondary"
          className={cn(
            "rounded-full text-[11px] font-semibold",
            item.status === "REQUESTED"
              ? "bg-warm-cta/12 text-warm-cta"
              : item.status === "CONFIRMED"
                ? "bg-secondary text-primary"
                : "bg-muted text-muted-foreground",
          )}
        >
          {appointmentStatusLabel(item.status)}
        </Badge>
      </div>

      {item.note ? (
        <p className="break-words rounded-xl bg-background/80 px-3.5 py-2.5 text-sm text-foreground ring-1 ring-border/60">
          Catatan pengguna: {item.note}
        </p>
      ) : null}

      {actionError ? (
        <FieldMessage invalid role="alert">
          {actionError}
        </FieldMessage>
      ) : null}

      {canConfirm || canComplete || canCancel ? (
        <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
          {canConfirm ? (
            <Button
              type="button"
              className="min-h-10 flex-1 rounded-xl font-semibold sm:flex-initial"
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
              className="min-h-10 flex-1 rounded-xl font-semibold sm:flex-initial"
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
              className="min-h-10 rounded-xl"
              aria-expanded={isCancelling}
              onClick={() => onToggleCancel(isCancelling ? null : item.id)}
            >
              {isCancelling ? "Tutup" : "Batalkan"}
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="border-t border-border/50 pt-2.5 text-xs text-muted-foreground">
          {item.status === "COMPLETED"
            ? "Sesi telah ditandai selesai."
            : item.status === "CANCELLED"
              ? "Janji temu telah dibatalkan."
              : "Tidak ada tindakan lanjutan untuk status ini."}
        </p>
      )}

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
 * Allows `PROFESSIONAL` or `ADMIN` accounts to add slots, inspect open
 * availability, and manage incoming appointments within backend RBAC boundaries.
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

  const [tab, setTab] = React.useState<WorkspaceTab>("jadwal");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");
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

  const professionalsQuery = useProfessionals(
    userId,
    allowed && (isAdmin || tab === "slots"),
  );
  const appointmentsQuery = useAppointments(userId, allowed);
  const createSlot = useCreateProfessionalSlot(userId);

  const professionals = professionalsQuery.data ?? [];
  const allAppointments = appointmentsQuery.data ?? [];
  const incomingAppointments = allAppointments.filter(
    (item) => !actorProfileId || item.userId !== actorProfileId,
  );
  const ownBookingCount = allAppointments.length - incomingAppointments.length;
  const matchedProfessionalId =
    professionalId ||
    incomingAppointments[0]?.professional.id ||
    allAppointments[0]?.professional.id ||
    professionals[0]?.id ||
    "";
  const effectiveProfessionalId = isAdmin
    ? professionalId || professionals[0]?.id || ""
    : matchedProfessionalId;

  const activeProfessional =
    professionals.find((prof) => prof.id === effectiveProfessionalId) ??
    professionals[0] ??
    null;

  const slotsQuery = useProfessionalSlots(
    userId,
    effectiveProfessionalId || null,
    allowed && tab === "slots" && Boolean(effectiveProfessionalId),
  );
  const openSlots = slotsQuery.data ?? [];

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

  const requestedCount = incomingAppointments.filter(
    (item) => item.status === "REQUESTED",
  ).length;
  const confirmedCount = incomingAppointments.filter(
    (item) => item.status === "CONFIRMED",
  ).length;
  const completedCount = incomingAppointments.filter(
    (item) => item.status === "COMPLETED",
  ).length;

  const filteredAppointments =
    statusFilter === "ALL"
      ? incomingAppointments
      : incomingAppointments.filter((item) => item.status === statusFilter);

  const summaryCards: ReadonlyArray<{
    filter: Exclude<StatusFilter, "ALL">;
    label: string;
    count: number;
    icon: React.ReactNode;
    accentClass: string;
  }> = [
    {
      filter: "REQUESTED",
      label: "Menunggu",
      count: requestedCount,
      icon: <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      accentClass: "text-warm-cta",
    },
    {
      filter: "CONFIRMED",
      label: "Terkonfirmasi",
      count: confirmedCount,
      icon: <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      accentClass: "text-primary",
    },
    {
      filter: "COMPLETED",
      label: "Selesai",
      count: completedCount,
      icon: (
        <CheckCircle2
          className="h-3.5 w-3.5 shrink-0 text-primary"
          aria-hidden="true"
        />
      ),
      accentClass: "text-muted-foreground",
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
      <header className="relative isolate rounded-2xl border border-primary/20 bg-secondary/65 p-4 shadow-[0_12px_28px_-14px_rgba(24,71,53,0.16)] sm:p-6 lg:pr-48">
        <PageHeader
          title="Workspace Profesional"
          description="Lihat permintaan jadwal, kelola slot ketersediaan, dan konfirmasi janji temu. Pembayaran tidak diproses di Pulih."
          className="border-0 pb-0 xl:items-center"
          actions={
            <Button asChild className="min-h-11 rounded-xl font-semibold shadow-[var(--control-shadow)]">
              <a href="#tambah-ketersediaan">
                <Plus className="size-4" aria-hidden="true" />
                Tambah waktu tersedia
              </a>
            </Button>
          }
        />
        <SoftEntrance className="pointer-events-none absolute right-6 top-1/2 hidden w-36 -translate-y-1/2 lg:block">
          <Image
            src="/illustrations/professional-calendar.webp"
            alt=""
            width={384}
            height={256}
            sizes="144px"
            loading="eager"
          />
        </SoftEntrance>
      </header>

      <section
        aria-label="Ringkasan jadwal profesional"
        className="grid grid-cols-3 gap-2.5 sm:gap-3.5"
      >
        {summaryCards.map((card) => {
          const active = tab === "jadwal" && statusFilter === card.filter;
          return (
            <button
              key={card.filter}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setTab("jadwal");
                setStatusFilter((prev) =>
                  prev === card.filter ? "ALL" : card.filter,
                );
              }}
              className={cn(
                "flex flex-col gap-1.5 rounded-2xl border p-3.5 text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-4",
                active
                  ? "border-primary/45 bg-secondary/50 shadow-[0_14px_28px_-14px_rgba(24,71,53,0.24)]"
                  : "border-border/65 bg-card shadow-[0_12px_24px_-14px_rgba(24,71,53,0.14)] hover:border-primary/30",
              )}
            >
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-[11px] font-semibold",
                  card.accentClass,
                )}
              >
                {card.icon}
                <span className="truncate">{card.label}</span>
              </span>
              <span className="font-display tabular-nums-idr text-2xl font-extrabold leading-none text-foreground sm:text-3xl">
                {card.count}
              </span>
            </button>
          );
        })}
      </section>

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-secondary px-4 py-3 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-10"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.68fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Tabs
            items={WORKSPACE_TABS}
            value={tab}
            onValueChange={(next) => setTab(next as WorkspaceTab)}
            idPrefix="professional"
          >
            <div {...getTabPanelProps("professional", "jadwal", tab === "jadwal")}>
              {tab === "jadwal" ? (
                <section
                  className="flex min-w-0 flex-col gap-3.5"
                  aria-labelledby="daftar-jadwal-masuk-title"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2
                        id="daftar-jadwal-masuk-title"
                        className="font-display text-base font-bold text-foreground sm:text-lg"
                      >
                        Jadwal masuk
                      </h2>
                      {statusFilter !== "ALL" ? (
                        <button
                          type="button"
                          onClick={() => setStatusFilter("ALL")}
                          className="inline-flex min-h-8 items-center rounded-full bg-secondary px-2.5 text-xs font-semibold text-primary hover:bg-secondary/80"
                        >
                          Tampilkan semua
                        </button>
                      ) : null}
                    </div>
                    {ownBookingCount > 0 ? (
                      <Link
                        href="/konsultasi"
                        className="inline-flex min-h-11 items-center text-xs font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                  ) : filteredAppointments.length === 0 ? (
                    <EmptyState
                      icon={<Calendar className="h-5 w-5" aria-hidden="true" />}
                      title={
                        statusFilter === "ALL"
                          ? "Belum ada permintaan janji masuk"
                          : "Tidak ada jadwal dengan status ini"
                      }
                      description={
                        statusFilter === "ALL"
                          ? "Tambahkan waktu tersedia untuk menampilkan pilihan jadwal."
                          : "Pilih filter lain atau tampilkan semua riwayat janji temu."
                      }
                      action={
                        statusFilter === "ALL" ? (
                          <Button
                            asChild
                            variant="outline"
                            className="min-h-11 rounded-xl"
                          >
                            <Link href="/konsultasi">Lihat halaman Konsultasi</Link>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            className="min-h-11 rounded-xl"
                            onClick={() => setStatusFilter("ALL")}
                          >
                            Tampilkan semua jadwal
                          </Button>
                        )
                      }
                    />
                  ) : (
                    <ul className="flex list-none flex-col gap-3">
                      {filteredAppointments.map((item) => {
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
              ) : null}
            </div>

            <div {...getTabPanelProps("professional", "slots", tab === "slots")}>
              {tab === "slots" ? (
                <section
                  className="flex min-w-0 flex-col gap-4"
                  aria-labelledby="slot-tersedia-title"
                >
                  {activeProfessional ? (
                    <div className="flex flex-col gap-2.5 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_12px_24px_-14px_rgba(24,71,53,0.12)] sm:p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-primary">
                          <Stethoscope className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-foreground sm:text-base">
                            {cleanProfessionalName(activeProfessional.displayName)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {cleanCategoryLabel(activeProfessional.category)}
                          </p>
                        </div>
                        <Badge
                          variant="secondary"
                          className="ml-auto rounded-full text-[11px]"
                        >
                          {openSlots.length} slot terbuka
                        </Badge>
                      </div>
                      {activeProfessional.specialties.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {activeProfessional.specialties.map((item) => (
                            <span
                              key={item}
                              className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-3">
                    <h2
                      id="slot-tersedia-title"
                      className="font-display text-base font-bold text-foreground sm:text-lg"
                    >
                      Slot ketersediaan terbuka
                    </h2>

                    {professionalsQuery.isLoading || slotsQuery.isLoading ? (
                      <LoadingState label="Memuat slot ketersediaan..." rows={2} />
                    ) : slotsQuery.isError ? (
                      <ErrorState
                        title="Slot ketersediaan gagal dimuat"
                        description={consultationErrorMessage(slotsQuery.error)}
                        onRetry={() => void slotsQuery.refetch()}
                      />
                    ) : openSlots.length === 0 ? (
                      <EmptyState
                        icon={<CalendarClock className="h-5 w-5" aria-hidden="true" />}
                        title="Belum ada slot terbuka"
                        description="Gunakan formulir Tambah slot ketersediaan di sebelah kanan untuk membuka jadwal baru."
                      />
                    ) : (
                      <ul className="flex list-none flex-col gap-2.5">
                        {openSlots.map((slot) => (
                          <li
                            key={slot.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_10px_22px_-14px_rgba(24,71,53,0.12)]"
                          >
                            <div className="flex min-w-0 flex-col gap-0.5">
                              <p className="text-sm font-semibold text-foreground">
                                {scheduleFormatter.formatRange(
                                  new Date(slot.startsAt),
                                  new Date(slot.endsAt),
                                )}{" "}
                                <span className="text-xs font-normal text-muted-foreground">
                                  (WIB)
                                </span>
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {cleanSlotKindLabel(slot.kind)}
                                {slot.kind === "PAID_EXTERNAL" && slot.feeIdr
                                  ? ` · ${formatIdr(slot.feeIdr)}`
                                  : ""}
                              </p>
                            </div>
                            <Badge
                              variant="secondary"
                              className="rounded-full bg-secondary text-[11px] font-semibold text-primary"
                            >
                              Terbuka
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              ) : null}
            </div>
          </Tabs>
        </div>

        <section
          id="tambah-ketersediaan"
          tabIndex={-1}
          className="flex min-w-0 scroll-mt-24 flex-col gap-4 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_14px_32px_-12px_rgba(24,71,53,0.14),0_4px_12px_-3px_rgba(24,71,53,0.06)] focus-visible:outline-2 focus-visible:outline-ring sm:p-5 lg:sticky lg:top-20"
          aria-labelledby="tambah-slot-title"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="tambah-slot-title"
              className="font-display text-base font-bold text-foreground sm:text-lg"
            >
              Tambah slot ketersediaan
            </h2>
            <p className="text-xs text-muted-foreground">
              Gunakan waktu di perangkatmu. Jadwal yang tersimpan ditampilkan dalam WIB.
            </p>
          </div>

          <form
            className="flex flex-col gap-3.5"
            onSubmit={handleCreateSlot}
            noValidate
          >
            {isAdmin ? (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-professional"
                  className="text-xs font-semibold text-foreground"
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
                      {cleanProfessionalName(prof.displayName)}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="slot-starts-at"
                  className="text-xs font-semibold text-foreground"
                >
                  Waktu mulai
                </label>
                <Input
                  id="slot-starts-at"
                  type="datetime-local"
                  className="w-full min-w-0 max-w-full rounded-xl"
                  value={startsAtLocal}
                  onChange={(event) => setStartsAtLocal(event.target.value)}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <label
                  htmlFor="slot-ends-at"
                  className="text-xs font-semibold text-foreground"
                >
                  Waktu selesai
                </label>
                <Input
                  id="slot-ends-at"
                  type="datetime-local"
                  className="w-full min-w-0 max-w-full rounded-xl"
                  value={endsAtLocal}
                  onChange={(event) => setEndsAtLocal(event.target.value)}
                />
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-kind"
                  className="text-xs font-semibold text-foreground"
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
                  <option value="FREE_INTRO">Sesi perkenalan gratis</option>
                  <option value="PAID_EXTERNAL">
                    Biaya di luar Pulih, tanpa transaksi di aplikasi
                  </option>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="slot-fee"
                  className="text-xs font-semibold text-foreground"
                >
                  Perkiraan biaya di luar Pulih (rupiah)
                </label>
                <Input
                  id="slot-fee"
                  inputMode="numeric"
                  className="rounded-xl"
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
              className="min-h-11 w-full rounded-xl font-semibold shadow-[var(--control-shadow)]"
              disabled={createSlot.isPending}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {createSlot.isPending ? "Menyimpan slot..." : "Tambah slot"}
            </Button>
          </form>
        </section>
      </div>

      <p className="flex items-center gap-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span>
          {incomingAppointments[0]?.nonClinicalNotice ??
            allAppointments[0]?.nonClinicalNotice ??
            NON_CLINICAL_FALLBACK_NOTICE}
        </span>
      </p>
    </div>
  );
}
