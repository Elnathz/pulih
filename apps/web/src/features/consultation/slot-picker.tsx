"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { formatDateTimeId, formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  slotDurationMinutes,
  slotKindLabel,
  type AvailabilitySlotItem,
} from "./constants";
import { consultationErrorMessage, useProfessionalSlots } from "./consultation-api";

export function SlotPicker({
  userId,
  professionalId,
  selectedSlotId,
  onSelectSlot,
  readOnly = false,
  compact = false,
}: {
  userId: string | null;
  professionalId: string;
  selectedSlotId: string | null;
  onSelectSlot?: (slot: AvailabilitySlotItem) => void;
  readOnly?: boolean;
  compact?: boolean;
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
        className="flex flex-col gap-2 rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground"
        role="status"
      >
        <p>
          Belum ada jadwal terbuka saat ini. Untuk bantuan profesional nyata tanpa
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
    <div className="flex flex-col gap-5">
      {(["FREE_INTRO", "PAID_EXTERNAL"] as const).map((kind) => {
        const slots = openSlots.filter((slot) => slot.kind === kind);
        if (slots.length === 0) return null;
        const label = slotKindLabel(kind);
        const isFree = kind === "FREE_INTRO";

        return (
          <section
            key={kind}
            className={cn(
              "flex flex-col gap-3 rounded-xl border p-3.5 sm:p-4",
              isFree
                ? "border-primary/20 bg-secondary/40"
                : "border-border bg-card",
            )}
            aria-label={label}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-foreground">{label}</h4>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    isFree
                      ? "bg-primary text-primary-foreground"
                      : "border border-warm-cta/30 bg-warm-cta/10 text-warm-cta",
                  )}
                >
                  {isFree ? "Gratis · Rp 0" : "Berbayar"}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {isFree
                  ? "Tanpa biaya untuk pemetaan awal dan menentukan langkah pendampingan yang sesuai."
                  : "Sesi pendampingan lanjutan dengan tarif sesuai jadwal. Pembayaran diselesaikan langsung di luar Pulih."}
              </p>
            </div>

            <ul
              className={cn(
                "grid list-none gap-2.5",
                compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2",
              )}
              aria-label={`Slot tersedia: ${label}`}
            >
              {slots.map((slot) => {
                const selected = selectedSlotId === slot.id;
                const duration = slotDurationMinutes(slot.startsAt, slot.endsAt);
                const priceLabel = isFree
                  ? "Gratis"
                  : slot.feeIdr
                    ? formatIdr(slot.feeIdr)
                    : "Tarif menyusul";

                const inner = (
                  <div className="flex w-full flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="tabular-nums-idr text-sm font-semibold text-foreground">
                        {formatDateTimeId(slot.startsAt)}
                      </span>
                      {!readOnly && selected ? (
                        <span className="shrink-0 text-xs font-semibold text-primary">
                          Dipilih
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="tabular-nums-idr text-muted-foreground">
                        s.d. {formatDateTimeId(slot.endsAt)}
                        {duration ? ` (${duration} menit)` : ""}
                      </span>
                      <span
                        className={cn(
                          "tabular-nums-idr inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          isFree
                            ? "bg-secondary text-secondary-foreground"
                            : "border border-warm-cta/25 bg-warm-cta/10 text-warm-cta",
                        )}
                      >
                        {priceLabel}
                      </span>
                    </div>
                  </div>
                );

                return (
                  <li key={slot.id} className="min-w-0">
                    {readOnly ? (
                      <div className="flex min-h-11 w-full rounded-xl border border-border bg-card px-3.5 py-3 text-left">
                        {inner}
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onSelectSlot?.(slot)}
                        className={cn(
                          "flex min-h-11 w-full rounded-xl px-3.5 py-3 text-left transition-[border-color,background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          selected
                            ? "border-2 border-primary bg-secondary/35 shadow-[var(--control-shadow)]"
                            : "border border-border bg-card hover:border-primary/45 hover:bg-background",
                        )}
                      >
                        {inner}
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
