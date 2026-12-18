"use client";

import * as React from "react";
import { ScrollText } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  AUDIT_ENTITY_TYPES,
  auditActionLabel,
  contentStatusLabel,
  reasonLabel,
  formatDateTimeId,
} from "./constants";
import { moderationErrorMessage, useAuditLogs } from "./moderation-api";

interface AuditPanelProps {
  userId: string | null;
}

/**
 * Append-only moderation audit trail (`GET /moderation/audit-logs`). The API
 * only returns moderation entity types and strips health/finance content, so
 * the panel renders the metadata as plain text.
 */
export function AuditPanel({ userId }: AuditPanelProps) {
  const [entityType, setEntityType] = React.useState("");
  const audit = useAuditLogs(userId, entityType);

  const items = React.useMemo(
    () => audit.data?.pages.flatMap((page) => page.items) ?? [],
    [audit.data],
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Riwayat keputusan moderasi">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Riwayat keputusan</h2>
        <p className="text-sm text-muted-foreground">
          Lihat keputusan moderator, pemberlakuan sanksi, dan perubahan izin tulis.
        </p>
      </div>

      <div className="flex flex-col gap-1.5 sm:max-w-xs">
        <label
          htmlFor="audit-entity"
          className="text-sm font-medium text-foreground"
        >
          Jenis catatan
        </label>
        <Select
          id="audit-entity"
          value={entityType}
          onChange={(event) => setEntityType(event.target.value)}
        >
          {AUDIT_ENTITY_TYPES.map((item) => (
            <option key={item.value || "all"} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </div>

      {audit.isLoading ? (
        <LoadingState label="Memuat riwayat..." rows={3} />
      ) : audit.isError ? (
        <ErrorState
          title="Riwayat gagal dimuat"
          description={moderationErrorMessage(audit.error)}
          onRetry={() => void audit.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada keputusan tercatat"
          description="Keputusan dan perubahan izin tulis akan muncul di sini."
        />
      ) : (
        <ul className="flex list-none flex-col gap-3">
          {items.map((entry) => {
            const metadata = entry.metadata ?? {};
            const reason = typeof metadata.reasonCode === "string" ? reasonLabel(metadata.reasonCode) : null;
            const status = typeof metadata.newStatus === "string" ? contentStatusLabel(metadata.newStatus) : null;
            return (
              <li key={entry.id}>
                <article className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{auditActionLabel(entry.action)}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {AUDIT_ENTITY_TYPES.find((type) => type.value === entry.entityType)?.label ?? "Catatan moderasi"}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatDateTimeId(entry.occurredAt)}
                    </span>
                  </div>
                  {reason && reason !== metadata.reasonCode && <p className="text-sm text-muted-foreground">Alasan: {reason}</p>}
                  {status && status !== metadata.newStatus && <p className="text-sm text-muted-foreground">Status setelah keputusan: {status}</p>}
                  {typeof metadata.newEnabled === "boolean" && (
                    <p className="text-sm text-muted-foreground">
                      {metadata.newEnabled ? "Pengguna bisa mengirim kiriman dan komentar." : "Pengguna hanya bisa membaca."}
                    </p>
                  )}
                  <details className="text-xs text-muted-foreground">
                    <summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                      Lihat kode rujukan
                    </summary>
                    <dl className="grid gap-2 border-t border-border pt-2 sm:grid-cols-2">
                      <div><dt>Kode kejadian</dt><dd className="break-all">{entry.requestId}</dd></div>
                      {entry.actorId && <div><dt>Kode petugas</dt><dd className="break-all">{entry.actorId}</dd></div>}
                      {entry.entityId && <div><dt>Kode catatan</dt><dd className="break-all">{entry.entityId}</dd></div>}
                    </dl>
                  </details>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {audit.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={audit.isFetchingNextPage}
          onClick={() => void audit.fetchNextPage()}
        >
          {audit.isFetchingNextPage ? "Memuat..." : "Muat catatan lain"}
        </Button>
      ) : null}
    </section>
  );
}
