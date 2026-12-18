"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ConsentPurpose, ConsentRecord } from "@pulih/contracts";
import { Badge } from "@/components/ui/badge";
import { LoadingState } from "@/components/shared/loading-state";
import { ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { ConfirmDialog } from "./confirm-dialog";
import {
  consentErrorNode,
  useActiveConsents,
  useConsentMutation,
  useRequiredConsentDocuments,
  type ConsentDocument,
} from "./consent-api";
import { CONSENT_PURPOSES, CONSENT_VERSIONS, recordConsentSchema } from "./schema";

interface ConsentEntry {
  granted: boolean;
  /** Record id from the server; null until a grant has succeeded (D-018). */
  consentId: string | null;
  /** Version the user agreed to; taken from the server record, never invented. */
  version: string | null;
  /** Official HTTPS document URL when exposed by `GET /me/consent-versions`. */
  documentUrl?: string | null;
  /**
   * One idempotency key per action, kept across retries of that same action and
   * dropped once it succeeds or the server rejects it with 409 (D-021).
   */
  idempotencyKey: string | null;
}

type ConsentState = Record<ConsentPurpose, ConsentEntry>;

/**
 * Seeds local state from `GET /me/consents` and optional `GET /me/consent-versions`.
 */
export function seedConsentState(
  records: ConsentRecord[],
  documents: ConsentDocument[] = [],
): ConsentState {
  const byPurpose = new Map<ConsentPurpose, ConsentRecord>();
  for (const record of records) {
    if (record.revokedAt === null) byPurpose.set(record.purpose, record);
  }
  const docsByPurpose = new Map<ConsentPurpose, ConsentDocument>();
  for (const doc of documents) {
    docsByPurpose.set(doc.purpose, doc);
  }

  return Object.fromEntries(
    CONSENT_PURPOSES.map((item) => {
      const active = byPurpose.get(item.purpose);
      const doc = docsByPurpose.get(item.purpose);
      const entry: ConsentEntry = active
        ? {
            granted: true,
            consentId: active.id,
            version: active.version,
            documentUrl: doc?.documentUrl ?? null,
            idempotencyKey: null,
          }
        : {
            granted: false,
            consentId: null,
            version: doc?.version ?? CONSENT_VERSIONS[item.purpose],
            documentUrl: doc?.documentUrl ?? null,
            idempotencyKey: null,
          };
      return [item.purpose, entry];
    }),
  ) as ConsentState;
}

/**
 * Builds the `POST /me/consents` body, or null when it cannot be built yet.
 *
 * Returns null while the version is still null: the backend compares the
 * submitted version exactly against `CONSENT_CURRENT_VERSIONS` and answers 503
 * when that config is empty (`consent-version.ts`). That is the intended state
 * today, not a defect — see D-017.
 */
export function toConsentRequest(
  purpose: ConsentPurpose,
  entry: ConsentEntry,
): { purpose: ConsentPurpose; version: string; granted: boolean; consentId: string } | null {
  if (!entry.version || !entry.consentId) return null;
  const parsed = recordConsentSchema.safeParse({
    purpose,
    version: entry.version,
    granted: entry.granted,
    consentId: entry.consentId,
  });
  return parsed.success ? parsed.data : null;
}

interface ConsentPanelProps {
  /** Authenticated profile id; without it the panel stays read-only. */
  userId?: string | null;
}

/**
 * Consent toggles per TDD 3.3 (PRD FR-00.2).
 *
 * Revoking is gated by a dialog because it stops future sharing; past records
 * are kept. Grants and revokes go to `POST /me/consents` with an
 * `Idempotency-Key` per action (D-021).
 */
export function ConsentPanel({ userId }: ConsentPanelProps) {
  const queryClient = useQueryClient();
  const consents = useActiveConsents(userId ?? null);
  const documents = useRequiredConsentDocuments(userId ?? null);
  const mutation = useConsentMutation(userId ?? null);
  const [state, setState] = React.useState<ConsentState>(() => seedConsentState([]));
  const [pendingRevoke, setPendingRevoke] = React.useState<ConsentPurpose | null>(null);

  // Re-seed when the server list or document catalog changes so the panel mirrors
  // reality, while preserving any in-flight idempotency key across catalog updates.
  const [seededFrom, setSeededFrom] = React.useState<typeof consents.data>(undefined);
  const [seededDocsFrom, setSeededDocsFrom] =
    React.useState<typeof documents.data>(undefined);
  if (consents.data !== seededFrom || documents.data !== seededDocsFrom) {
    setSeededFrom(consents.data);
    setSeededDocsFrom(documents.data);
    setState(seedConsentState(consents.data ?? [], documents.data ?? []));
  }

  const pendingItem = CONSENT_PURPOSES.find((item) => item.purpose === pendingRevoke);

  async function submit(purpose: ConsentPurpose, next: ConsentEntry) {
    const body = toConsentRequest(purpose, next);
    if (!body) return;
    const key = next.idempotencyKey ?? crypto.randomUUID();
    // Freeze both the record id and the key now, and leave `granted` alone: this
    // is the in-flight state. A retry must rebuild a byte-identical payload, so
    // anything that feeds the request hash has to survive the failure. Flipping
    // `granted` here would also show a revoke the server has not accepted yet.
    setState((prev) => ({
      ...prev,
      [purpose]: {
        ...prev[purpose],
        consentId: next.consentId,
        idempotencyKey: key,
      },
    }));

    try {
      const record = await mutation.mutateAsync({
        ...body,
        idempotencyKey: key,
      });
      // The server owns the record id and version. A revoked record keeps no
      // usable id, so the next grant mints a fresh one instead of replaying a
      // id the backend already closed (D-018, D-021).
      setState((prev) => ({
        ...prev,
        [purpose]: {
          granted: record.revokedAt === null,
          consentId: record.revokedAt === null ? record.id : null,
          version: record.version,
          idempotencyKey: null,
        },
      }));
    } catch (error) {
      // Keep the key so a retry reuses it (same action, same payload, D-021).
      // A 409 means the action is stale: drop the key and refetch instead.
      const stale = error instanceof ApiClientError && error.status === 409;
      if (stale) {
        // Drop the key so the retry is a new action, and refetch: the server
        // already moved on. Current visual state is kept until the refetch
        // lands, rather than guessing which way it went.
        setState((prev) => ({
          ...prev,
          [purpose]: { ...prev[purpose], idempotencyKey: null },
        }));
        await queryClient.invalidateQueries({ queryKey: queryKeys.consents(userId ?? "anonymous") });
      }
    }
  }

  function grant(purpose: ConsentPurpose) {
    const entry = state[purpose];
    const version = entry.version ?? CONSENT_VERSIONS[purpose];
    void submit(purpose, {
      // Record id and key are minted once per action and kept in state, so a
      // retry after a failure replays a byte-identical payload. A new UUID per
      // click would change the hash under the same key and earn a 409 (D-021).
      consentId: entry.consentId ?? crypto.randomUUID(),
      granted: true,
      version,
      documentUrl: entry.documentUrl,
      idempotencyKey: entry.idempotencyKey,
    });
  }

  function revoke(purpose: ConsentPurpose) {
    const entry = state[purpose];
    if (!entry.consentId || !entry.version) return;
    // `entry` carries the key from a previous failed attempt, if any.
    void submit(purpose, { ...entry, granted: false });
  }

  if (consents.isPending && userId) {
    return <LoadingState label="Memuat persetujuan…" />;
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border">
        {CONSENT_PURPOSES.map((item) => {
          const entry = state[item.purpose];
          const labelId = `consent-${item.purpose}-label`;
          const versionReady = entry.version !== null;
          const busy = mutation.isPending;
          return (
            <li
              key={item.purpose}
              className="flex items-center justify-between gap-4 py-3"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span id={labelId} className="text-sm text-foreground">
                  {item.label}
                </span>
                {item.required ? (
                  <Badge variant="outline">wajib</Badge>
                ) : null}
                {entry.documentUrl ? (
                  <a
                    href={entry.documentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Baca dokumen (v{entry.version})
                  </a>
                ) : null}
                {!versionReady ? (
                  <span className="text-xs text-muted-foreground">
                    versi belum ditetapkan
                  </span>
                ) : null}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={entry.granted}
                aria-labelledby={labelId}
                disabled={busy || !versionReady}
                onClick={() =>
                  entry.granted
                    ? setPendingRevoke(item.purpose)
                    : grant(item.purpose)
                }
                className="inline-flex h-11 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-55"
              >
                <span className="sr-only">
                  {entry.granted ? "Diberikan" : "Dicabut"}
                </span>
                <span
                  aria-hidden="true"
                  data-state={entry.granted ? "on" : "off"}
                  className="group flex h-6 w-11 items-center rounded-full border border-input/55 bg-surface-dim p-0.5 transition-[background-color,border-color] duration-150 data-[state=on]:border-primary data-[state=on]:bg-primary"
                >
                  <span
                    aria-hidden="true"
                    className="size-[18px] rounded-full bg-card transition-transform duration-150 group-data-[state=on]:translate-x-5"
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {consentErrorNode(mutation.error)}

      <ConfirmDialog
        open={pendingRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRevoke(null);
        }}
        title="Cabut persetujuan?"
        description={`Mencabut "${pendingItem?.label ?? ""}" menghentikan pembagian data ke depan. Data yang sudah tercatat tetap disimpan sesuai kewajiban retensi.`}
        confirmLabel="Cabut persetujuan"
        destructive
        onConfirm={() => {
          if (pendingRevoke) revoke(pendingRevoke);
        }}
      />

      {!userId ? (
        <p className="text-xs text-muted-foreground">
          Masuk dulu untuk mencatat persetujuan ke server.
        </p>
      ) : null}
    </div>
  );
}

