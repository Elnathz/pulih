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
    <section className="flex flex-col gap-4" aria-label="Audit moderasi">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Audit</h2>
        <p className="text-sm text-muted-foreground">
          Jejak tindakan moderator. Audit tidak memuat isi kesehatan atau
          keuangan privat, dan tidak bisa diubah dari panel ini.
        </p>
      </div>

      <div className="flex flex-col gap-1.5 sm:max-w-xs">
        <label
          htmlFor="audit-entity"
          className="text-sm font-medium text-foreground"
        >
          Jenis entitas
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
        <LoadingState label="Memuat audit..." rows={3} />
      ) : audit.isError ? (
        <ErrorState
          title="Audit gagal dimuat"
          description={moderationErrorMessage(audit.error)}
          onRetry={() => void audit.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada catatan audit"
          description="Setiap keputusan moderator, sanksi, dan perubahan kill switch akan muncul di sini."
        />
      ) : (
        <ul className="flex list-none flex-col gap-3">
          {items.map((entry) => (
            <li key={entry.id}>
              <article className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{auditActionLabel(entry.action)}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {entry.entityType}
                  </span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatDateTimeId(entry.occurredAt)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Entitas:{" "}
                  <span className="font-mono">{entry.entityId ?? "—"}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Aktor:{" "}
                  <span className="font-mono">{entry.actorId ?? "sistem"}</span>
                  {" · "}Permintaan:{" "}
                  <span className="font-mono">{entry.requestId}</span>
                </p>
                {Object.keys(entry.metadata ?? {}).length > 0 ? (
                  <details className="text-xs text-muted-foreground">
                    <summary className="cursor-pointer select-none text-foreground">
                      Metadata
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-muted p-3 text-xs">
                      {JSON.stringify(entry.metadata, null, 2)}
                    </pre>
                  </details>
                ) : null}
              </article>
            </li>
          ))}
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
          {audit.isFetchingNextPage ? "Memuat..." : "Muat audit lain"}
        </Button>
      ) : null}
    </section>
  );
}