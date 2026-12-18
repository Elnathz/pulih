"use client";

import * as React from "react";
import { BadgeCheck, ShieldOff } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { Select } from "@/components/ui/select";
import { formatDateTimeId } from "@/lib/format";
import { partnerOrganizationName } from "@/features/karya/constants";
import {
  adminErrorMessage,
  useAdminPartners,
  useDecidePartner,
} from "./admin-api";
import {
  KARYA_REASONS,
  PARTNER_STATUS_OPTIONS,
  karyaReasonLabel,
  partnerStatusLabel,
  type KaryaReasonCode,
  type PartnerDecision,
  type PartnerProfile,
} from "./constants";

const APPROVE_REASONS = KARYA_REASONS.filter((reason) =>
  ["PARTNER_VERIFIED", "OTHER"].includes(reason.value),
);

const SUSPEND_REASONS = KARYA_REASONS.filter((reason) =>
  ["PARTNER_SUSPENDED", "POLICY_VIOLATION", "TERMS_INCOMPLETE", "OTHER"].includes(
    reason.value,
  ),
);

/**
 * Which decisions the API accepts from each partner status (`decidePartner` in
 * `karya.service.ts`). Offering a same-status decision would only produce a 409,
 * and a `VERIFIED` partner could otherwise never be suspended.
 */
function decisionsForStatus(status: string | undefined): PartnerDecision[] {
  if (status === "VERIFIED") return ["SUSPEND"];
  if (status === "SUSPENDED") return ["APPROVE"];
  return ["APPROVE", "SUSPEND"];
}

function defaultReasonForDecision(decision: PartnerDecision): KaryaReasonCode {
  return decision === "APPROVE" ? "PARTNER_VERIFIED" : "PARTNER_SUSPENDED";
}

interface PartnerPanelProps {
  userId: string | null;
}

/**
 * Partner verification (`GET /admin/partners`, `POST /admin/partners/:id/decision`,
 * WBS 3.4.2). Verification here is a business-eligibility check, not a
 * professional credential check; the API has no endpoint for the latter yet.
 */
export function PartnerPanel({ userId }: PartnerPanelProps) {
  const [status, setStatus] = React.useState("PENDING");
  const [target, setTarget] = React.useState<PartnerProfile | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const partners = useAdminPartners(userId, status);
  const decide = useDecidePartner(userId);

  const items = React.useMemo(
    () => partners.data?.pages.flatMap((page) => page.items) ?? [],
    [partners.data],
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Verifikasi mitra">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-display text-base font-bold text-foreground sm:text-lg">
            Verifikasi mitra
          </h2>
          <p className="text-xs text-muted-foreground">
            Setujui mitra sebelum pekerjaannya dapat tampil di Karya.
          </p>
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-52">
          <label htmlFor="partner-status" className="text-xs font-medium text-muted-foreground">
            Status
          </label>
          <Select
            id="partner-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {PARTNER_STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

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

      {partners.isLoading ? (
        <LoadingState label="Memuat mitra..." rows={2} />
      ) : partners.isError ? (
        <ErrorState
          title="Daftar mitra gagal dimuat"
          description={adminErrorMessage(partners.error)}
          onRetry={() => void partners.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<BadgeCheck className="h-5 w-5" aria-hidden="true" />}
          title="Tidak ada mitra"
          description="Belum ada mitra dengan status ini."
        />
      ) : (
        <ul className="flex list-none flex-col gap-3">
          {items.map((partner) => (
            <li key={partner.id}>
              <article className="flex flex-col gap-3 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_12px_26px_-14px_rgba(24,71,53,0.14)] sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-foreground">
                    {partnerOrganizationName(partner)}
                  </span>
                  <Badge variant="outline" className="rounded-full text-[11px]">
                    {partnerStatusLabel(partner.status)}
                  </Badge>
                  {partner.demoOnly ? (
                    <Badge variant="secondary" className="rounded-full text-[11px]">
                      Tanpa pembayaran nyata
                    </Badge>
                  ) : null}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatDateTimeId(partner.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{partner.description}</p>
                <p className="text-xs text-muted-foreground">
                  Pemilik: @{partner.ownerUsername}
                </p>
                {partner.reviewReasonCode ? (
                  <p className="text-xs text-muted-foreground">
                    Alasan terakhir: {karyaReasonLabel(partner.reviewReasonCode)}
                  </p>
                ) : null}
                <div className="border-t border-border pt-3">
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-11"
                    onClick={() => {
                      decide.reset();
                      setTarget(partner);
                    }}
                  >
                    {partner.status === "VERIFIED" ? "Suspend mitra" : "Tinjau mitra"}
                  </Button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {partners.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={partners.isFetchingNextPage}
          onClick={() => void partners.fetchNextPage()}
        >
          {partners.isFetchingNextPage ? "Memuat..." : "Muat mitra lain"}
        </Button>
      ) : null}

      <PartnerDecisionDialog
        key={`partner-${target?.id ?? "none"}`}
        partner={target}
        onClose={() => setTarget(null)}
        submitting={decide.isPending}
        errorMessage={decide.isError ? adminErrorMessage(decide.error) : null}
        onSubmit={(input) => {
          if (!target) return;
          decide.mutate(
            { partnerId: target.id, ...input },
            {
              onSuccess: () => {
                setTarget(null);
                setNotice(
                  input.decision === "APPROVE"
                    ? "Mitra disetujui dan bisa membuka pekerjaan."
                    : "Mitra disuspend. Pekerjaan barunya ditahan.",
                );
              },
            },
          );
        }}
      />
    </section>
  );
}

interface PartnerDecisionDialogProps {
  partner: PartnerProfile | null;
  onClose: () => void;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (input: { decision: PartnerDecision; reasonCode: KaryaReasonCode }) => void;
}

function PartnerDecisionDialog({
  partner,
  onClose,
  submitting,
  errorMessage,
  onSubmit,
}: PartnerDecisionDialogProps) {
  const decisions = React.useMemo(
    () => decisionsForStatus(partner?.status),
    [partner?.status],
  );
  const [decision, setDecision] = React.useState<PartnerDecision>(decisions[0] ?? "APPROVE");
  const [reasonCode, setReasonCode] = React.useState<KaryaReasonCode>(
    defaultReasonForDecision(decisions[0] ?? "APPROVE"),
  );

  const reasons = decision === "APPROVE" ? APPROVE_REASONS : SUSPEND_REASONS;
  const suspendOnly = decisions.length === 1 && decisions[0] === "SUSPEND";

  return (
    <Dialog
      open={Boolean(partner)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <div className="flex flex-col gap-1">
          <DialogTitle>{suspendOnly ? "Suspend mitra" : "Tinjau mitra"}</DialogTitle>
          <DialogDescription>
            {partner
              ? `${partnerOrganizationName(partner)} · status sekarang ${partnerStatusLabel(partner.status)}. Keputusan tercatat di audit log.`
              : "Pilih keputusan untuk mitra ini."}
          </DialogDescription>
        </div>

        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit({ decision, reasonCode });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="partner-decision" className="text-sm font-medium text-foreground">
              Keputusan
            </label>
            <Select
              id="partner-decision"
              value={decision}
              disabled={decisions.length === 1}
              onChange={(event) => {
                const next = event.target.value as PartnerDecision;
                setDecision(next);
                setReasonCode(defaultReasonForDecision(next));
              }}
            >
              {decisions.map((value) => (
                <option key={value} value={value}>
                  {value === "APPROVE" ? "Setujui sebagai mitra" : "Suspend mitra"}
                </option>
              ))}
            </Select>
            {decisions.length === 1 ? (
              <p className="text-xs text-muted-foreground">
                {suspendOnly
                  ? "Mitra ini sudah terverifikasi. Satu-satunya perubahan status yang tersedia adalah suspend."
                  : "Mitra ini sedang disuspend. Satu-satunya perubahan status yang tersedia adalah menyetujui kembali."}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="partner-reason" className="text-sm font-medium text-foreground">
              Alasan
            </label>
            <Select
              id="partner-reason"
              value={reasonCode}
              onChange={(event) => setReasonCode(event.target.value as KaryaReasonCode)}
            >
              {reasons.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </Select>
          </div>

          {decision === "SUSPEND" ? (
            <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              <ShieldOff className="mr-1 inline h-4 w-4" aria-hidden="true" />
              Suspend menahan pekerjaan mitra dan mencegahnya membuka pekerjaan
              baru. Pekerja yang sudah mengambil tugas tetap bisa menyelesaikannya.
            </p>
          ) : null}

          {errorMessage ? (
            <FieldMessage invalid role="alert">
              {errorMessage}
            </FieldMessage>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={onClose}
            >
              Batal
            </Button>
            <Button type="submit" className="min-h-11" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan keputusan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}