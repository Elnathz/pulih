"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { formatDateId, formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  MAX_PAYDAY_ITEMS,
  PAYDAY_MANUAL_FALLBACK_NOTICE,
  PAYDAY_NOTE_MAX_LENGTH,
  shiftMonthKey,
  toIdrPayload,
  type PaydayOverview,
} from "./constants";
import {
  financeErrorMessage,
  usePaydayOverview,
  useTogglePaydayItem,
  useUpsertPaydayPlan,
} from "./finance-api";

interface PaydayPanelProps {
  userId: string | null;
  onNotice: (message: string) => void;
  enabled?: boolean;
}

interface DraftItemRow {
  key: string;
  id?: string;
  label: string;
  targetInput: string;
}

function makeEmptyDraftRow(index: number): DraftItemRow {
  return { key: `new-${index}-${Math.random().toString(36).slice(2, 7)}`, label: "", targetInput: "" };
}

function seedDraftRows(overview: PaydayOverview | undefined): DraftItemRow[] {
  if (!overview || !overview.hasPlan) {
    return [makeEmptyDraftRow(0)];
  }
  const active = overview.items.filter((item) => item.active);
  if (active.length === 0) {
    return [makeEmptyDraftRow(0)];
  }
  return active.map((item) => ({
    key: item.id,
    id: item.id,
    label: item.label,
    targetInput: item.targetIdr,
  }));
}

interface PaydayPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string | null;
  overview: PaydayOverview | undefined;
  onNotice: (message: string) => void;
}

function PaydayPlanDialog({
  open,
  onOpenChange,
  userId,
  overview,
  onNotice,
}: PaydayPlanDialogProps) {
  const upsert = useUpsertPaydayPlan(userId);
  const [paydayDay, setPaydayDay] = React.useState(
    overview?.paydayDay ? String(overview.paydayDay) : "25",
  );
  const [reminderOptIn, setReminderOptIn] = React.useState(
    overview?.reminderOptIn ?? true,
  );
  const [note, setNote] = React.useState(overview?.note ?? "");
  const [rows, setRows] = React.useState<DraftItemRow[]>(() =>
    seedDraftRows(overview),
  );
  const [fieldError, setFieldError] = React.useState<string | null>(null);

  function addRow() {
    if (rows.length >= MAX_PAYDAY_ITEMS) return;
    setRows((current) => [...current, makeEmptyDraftRow(current.length)]);
  }

  function removeRow(key: string) {
    if (rows.length <= 1) return;
    setRows((current) => current.filter((row) => row.key !== key));
  }

  function updateRow(
    key: string,
    patch: Partial<Pick<DraftItemRow, "label" | "targetInput">>,
  ) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);

    const dayNumber = Number(paydayDay.trim());
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 31) {
      setFieldError("Tanggal gajian harus angka bulat antara 1 sampai 31.");
      return;
    }

    const itemsPayload: Array<{ id?: string; label: string; targetIdr: string }> =
      [];
    for (const row of rows) {
      const label = row.label.trim();
      if (label.length < 2 || label.length > 80) {
        setFieldError("Nama setiap pos harus antara 2 sampai 80 karakter.");
        return;
      }
      const targetIdr = toIdrPayload(row.targetInput, false);
      if (!targetIdr) {
        setFieldError("Nominal target harus Rupiah bulat lebih dari nol.");
        return;
      }
      itemsPayload.push({
        ...(row.id ? { id: row.id } : {}),
        label,
        targetIdr,
      });
    }

    upsert.mutate(
      {
        paydayDay: dayNumber,
        reminderOptIn,
        note: note.trim(),
        items: itemsPayload,
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          onNotice(
            "Rencana gajian tersimpan sebagai checklist manual tanpa transfer otomatis.",
          );
        },
        onError: (error) => {
          setFieldError(financeErrorMessage(error));
        },
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogTitle>
          {overview?.hasPlan ? "Ubah rencana gajian" : "Atur checklist gajian"}
        </DialogTitle>
        <DialogDescription>
          Susun jadwal tanggal gajian dan pos alokasi manualmu. Menghapus pos
          dari rencana tidak menghapus riwayat yang sudah selesai di bulan lalu.
        </DialogDescription>

        <form onSubmit={handleSave} noValidate className="flex flex-col gap-4">
          <FormField
            id="payday-day"
            label="Tanggal gajian tiap bulan (1–31)"
            hint="Jika tanggal tidak ada di bulan tertentu, sistem menyesuaikan ke hari terakhir bulan itu."
          >
            <Input
              id="payday-day"
              type="number"
              min={1}
              max={31}
              inputMode="numeric"
              value={paydayDay}
              onChange={(event) => setPaydayDay(event.target.value)}
            />
          </FormField>

          <label
            htmlFor="payday-reminder"
            className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3 text-sm"
          >
            <Checkbox
              id="payday-reminder"
              checked={reminderOptIn}
              onChange={(event) => setReminderOptIn(event.target.checked)}
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-medium text-foreground">
                Aktifkan tanda masa gajian di aplikasi
              </span>
              <span className="text-xs text-muted-foreground">
                Menampilkan penanda H-1 sampai H+2 mendekati tanggal gajianmu.
              </span>
            </span>
          </label>

          <FormField
            id="payday-note"
            label="Catatan pribadi (opsional)"
            hint="Terenkripsi di server dan hanya terlihat olehmu."
          >
            <Textarea
              id="payday-note"
              rows={2}
              maxLength={PAYDAY_NOTE_MAX_LENGTH}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </FormField>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-foreground">
                Daftar pos alokasi (maks {MAX_PAYDAY_ITEMS})
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                disabled={rows.length >= MAX_PAYDAY_ITEMS}
                onClick={addRow}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah pos
              </Button>
            </div>

            {rows.map((row, index) => {
              const labelId = `payday-item-label-${index}`;
              const targetId = `payday-item-target-${index}`;
              return (
                <div
                  key={row.key}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-end"
                >
                  <FormField
                    id={labelId}
                    label={`Nama pos #${index + 1}`}
                    className="min-w-0 flex-1"
                  >
                    <Input
                      id={labelId}
                      maxLength={80}
                      placeholder="Kebutuhan pokok"
                      value={row.label}
                      onChange={(event) =>
                        updateRow(row.key, { label: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField
                    id={targetId}
                    label={`Target pos #${index + 1} (Rp)`}
                    className="sm:w-40"
                  >
                    <Input
                      id={targetId}
                      inputMode="numeric"
                      placeholder="1500000"
                      value={row.targetInput}
                      onChange={(event) =>
                        updateRow(row.key, { targetInput: event.target.value })
                      }
                    />
                  </FormField>
                  {rows.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="min-h-11 min-w-11 shrink-0"
                      aria-label={`Hapus pos #${index + 1}`}
                      onClick={() => removeRow(row.key)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>

          {fieldError ? (
            <Alert variant="destructive">
              <AlertDescription>{fieldError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={upsert.isPending}
            >
              {upsert.isPending ? "Menyimpan…" : "Simpan rencana gajian"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Manual Payday Checklist panel (`D-036`, `PRD FR-05.3`). Never triggers automatic
 * bank transfers and preserves deactivated items when checked in older cycles.
 */
export function PaydayPanel({
  userId,
  onNotice,
  enabled = true,
}: PaydayPanelProps) {
  const [selectedCycle, setSelectedCycle] = React.useState<string | undefined>(
    undefined,
  );
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [toggleError, setToggleError] = React.useState<string | null>(null);

  const overviewQuery = usePaydayOverview(userId, selectedCycle, enabled);
  const toggleItem = useTogglePaydayItem(userId);

  if (!enabled) return null;

  if (overviewQuery.isLoading) {
    return <LoadingState label="Memuat checklist gajian..." rows={3} />;
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <ErrorState
        title="Checklist gajian gagal dimuat"
        description={financeErrorMessage(overviewQuery.error)}
        onRetry={() => void overviewQuery.refetch()}
      />
    );
  }

  const data = overviewQuery.data;
  const activeCycle = selectedCycle ?? data.cycleMonth;
  const activeItems = data.items.filter((item) => item.active);
  const archivedCheckedItems = data.items.filter(
    (item) => !item.active && item.checked,
  );

  function handleToggle(itemId: string, nextChecked: boolean) {
    setToggleError(null);
    toggleItem.mutate(
      {
        cycleMonth: data.cycleMonth,
        itemId,
        body: { checked: nextChecked },
      },
      {
        onSuccess: (updated) => {
          onNotice(
            `${updated.completedCount} dari ${updated.totalActiveCount} pos selesai untuk siklus ${updated.cycleMonth}.`,
          );
        },
        onError: (error) => {
          setToggleError(financeErrorMessage(error));
        },
      },
    );
  }

  const completionRatio =
    data.totalActiveCount > 0
      ? Math.round((data.completedCount / data.totalActiveCount) * 100)
      : 0;

  return (
    <section className="flex flex-col gap-4" aria-label="Checklist hari gajian">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-display text-base font-bold text-foreground sm:text-lg">
            Checklist hari gajian
          </h3>
          <p className="max-w-2xl text-xs text-muted-foreground">
            {data.disclaimer || PAYDAY_MANUAL_FALLBACK_NOTICE}
          </p>
        </div>

        <Button
          type="button"
          className="min-h-11 w-full shrink-0 rounded-xl font-semibold shadow-[var(--control-shadow)] sm:w-auto"
          onClick={() => setDialogOpen(true)}
        >
          {data.hasPlan ? "Ubah rencana gajian" : "Atur checklist gajian"}
        </Button>
      </div>

      {!data.hasPlan ? (
        <EmptyState
          icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada rencana hari gajian"
          description="Catat tanggal gajian dan pos alokasi prioritasmu supaya uang masuk langsung terarah ke kebutuhan pokok, cicilan, dan dana cadangan."
        />
      ) : (
        <div className="flex flex-col gap-4 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_14px_32px_-12px_rgba(24,71,53,0.14),0_4px_12px_-3px_rgba(24,71,53,0.06)] sm:p-5">
          <div className="flex flex-col gap-3 border-b border-border/65 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-bold text-foreground">
                  Siklus {data.cycleMonth}
                </span>
                {data.isPaydayWindow ? (
                  <Badge variant="secondary" className="rounded-full text-[11px]">
                    Masa gajian (H-1 s.d. H+2)
                  </Badge>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                Jadwal gajian:{" "}
                {data.effectivePaydayDate
                  ? formatDateId(data.effectivePaydayDate)
                  : `Tanggal ${data.paydayDay}`}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="min-h-10 min-w-10 rounded-xl"
                aria-label="Bulan gajian sebelumnya"
                onClick={() => setSelectedCycle(shiftMonthKey(activeCycle, -1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-10 flex-1 rounded-xl sm:flex-initial"
                onClick={() => setSelectedCycle(undefined)}
              >
                Bulan ini
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="min-h-10 min-w-10 rounded-xl"
                aria-label="Bulan gajian berikutnya"
                onClick={() => setSelectedCycle(shiftMonthKey(activeCycle, 1))}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="tabular-nums-idr font-semibold text-foreground">
                {data.completedCount} dari {data.totalActiveCount} pos selesai
              </span>
              <span className="tabular-nums-idr text-muted-foreground">
                {formatIdr(data.completedTargetIdr)} /{" "}
                {formatIdr(data.totalTargetIdr)}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${completionRatio}%` }}
              />
            </div>
          </div>

          {data.note ? (
            <p className="whitespace-pre-line break-words rounded-xl bg-background/75 px-3.5 py-2.5 text-xs text-foreground ring-1 ring-border/55">
              {data.note}
            </p>
          ) : null}

          {toggleError ? (
            <Alert variant="destructive">
              <AlertDescription>{toggleError}</AlertDescription>
            </Alert>
          ) : null}

          <ul className="flex list-none flex-col gap-2">
            {activeItems.map((item) => {
              const checkboxId = `payday-check-${item.id}`;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "rounded-xl border p-3.5 transition-colors",
                    item.checked
                      ? "border-primary/35 bg-secondary/45"
                      : "border-border/70 bg-background/60 hover:border-primary/30 hover:bg-card",
                  )}
                >
                  <label
                    htmlFor={checkboxId}
                    className="flex cursor-pointer items-center justify-between gap-3"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <Checkbox
                        id={checkboxId}
                        checked={item.checked}
                        disabled={toggleItem.isPending}
                        onChange={(event) =>
                          handleToggle(item.id, event.target.checked)
                        }
                      />
                      <span
                        className={cn(
                          "break-words text-sm font-medium",
                          item.checked
                            ? "text-primary"
                            : "text-foreground",
                        )}
                      >
                        {item.label}
                      </span>
                    </span>
                    <span className="tabular-nums-idr shrink-0 text-sm font-semibold text-foreground">
                      {formatIdr(item.targetIdr)}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>

          {archivedCheckedItems.length > 0 ? (
            <div className="flex flex-col gap-2 border-t border-border/65 pt-3">
              <p className="text-xs font-medium text-muted-foreground">
                Riwayat pos selesai sebelum perubahan rencana
              </p>
              <ul className="flex list-none flex-col gap-1.5">
                {archivedCheckedItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-background/60 px-3 py-2 text-xs text-muted-foreground"
                  >
                    <span className="break-words">{item.label}</span>
                    <span className="tabular-nums-idr shrink-0">
                      {formatIdr(item.targetIdr)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}

      {dialogOpen ? (
        <PaydayPlanDialog
          key={`${data.hasPlan ? "edit" : "create"}-${data.updatedAt ?? "new"}`}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          userId={userId}
          overview={data}
          onNotice={onNotice}
        />
      ) : null}
    </section>
  );
}
