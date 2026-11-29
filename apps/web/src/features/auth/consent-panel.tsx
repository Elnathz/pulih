"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "./confirm-dialog";
import {
  CONSENT_PURPOSES,
  CONSENT_VERSIONS,
  recordConsentSchema,
  type ConsentPurpose,
  type RecordConsentInput,
} from "./schema";

interface ConsentEntry {
  granted: boolean;
  /**
   * Client-generated UUID of the consent record; reused on retry (D-020).
   * Null until first granted: ids are minted in the grant handler, because
   * `crypto.randomUUID()` during render breaks static prerendering.
   */
  consentId: string | null;
  /** Version the user agreed to; null while the approved version is undecided. */
  version: string | null;
}

type ConsentState = Record<ConsentPurpose, ConsentEntry>;

function initialState(): ConsentState {
  return Object.fromEntries(
    CONSENT_PURPOSES.map((item) => [
      item.purpose,
      { granted: false, consentId: null, version: null },
    ]),
  ) as ConsentState;
}

/**
 * Builds the `POST /me/consents` payload (D-017, D-018, D-020).
 *
 * Returns null while `CONSENT_VERSIONS[purpose]` is still null, because the
 * backend compares the submitted version exactly against
 * `CONSENT_CURRENT_VERSIONS` and answers 503 when that config is empty
 * (`consent-version.ts`). That is the intended state today, not a defect.
 *
 * When wiring WBS 1.8: keep the `id` from the `ConsentRecord` response as the
 * `consentId` for the next revoke (D-018). The id minted here only identifies
 * the grant request.
 */
export function toConsentRequest(
  purpose: ConsentPurpose,
  entry: ConsentEntry,
): RecordConsentInput | null {
  const version = entry.granted
    ? (entry.version ?? CONSENT_VERSIONS[purpose])
    : entry.version;
  const candidate = {
    purpose,
    version,
    granted: entry.granted,
    consentId: entry.consentId,
  };
  const parsed = recordConsentSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

/**
 * Consent toggles per TDD 3.3. Revoking is gated by a dialog because it stops
 * future sharing; past records are kept.
 *
 * ponytail: state is local until the Supabase session exists (WBS 1.8). When it
 * does, replace `toConsentRequest` output with a TanStack Query mutation and
 * seed this state from `GET /me/consents`.
 */
export function ConsentPanel() {
  const [state, setState] = React.useState<ConsentState>(initialState);
  const [pendingRevoke, setPendingRevoke] = React.useState<ConsentPurpose | null>(
    null,
  );

  const pendingItem = CONSENT_PURPOSES.find(
    (item) => item.purpose === pendingRevoke,
  );

  function grant(purpose: ConsentPurpose) {
    const entry = state[purpose];
    const version = entry.version ?? CONSENT_VERSIONS[purpose];
    setState((prev) => ({
      ...prev,
      [purpose]: {
        // A fresh grant needs a fresh record id; reusing a revoked one is a 409.
        consentId: entry.granted ? entry.consentId : crypto.randomUUID(),
        granted: true,
        version,
      },
    }));
  }

  function revoke(purpose: ConsentPurpose) {
    setState((prev) => ({
      ...prev,
      [purpose]: { ...prev[purpose], granted: false },
    }));
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border">
        {CONSENT_PURPOSES.map((item) => {
          const entry = state[item.purpose];
          const labelId = `consent-${item.purpose}-label`;
          const versionReady =
            (entry.version ?? CONSENT_VERSIONS[item.purpose]) !== null;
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
                onClick={() =>
                  entry.granted
                    ? setPendingRevoke(item.purpose)
                    : grant(item.purpose)
                }
                className="inline-flex h-11 w-12 shrink-0 items-center rounded-full px-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="sr-only">
                  {entry.granted ? "Diberikan" : "Dicabut"}
                </span>
                <span
                  aria-hidden="true"
                  data-state={entry.granted ? "on" : "off"}
                  className="group flex h-6 w-11 items-center rounded-full border border-border bg-muted transition-colors data-[state=on]:border-primary data-[state=on]:bg-primary"
                >
                  <span
                    aria-hidden="true"
                    className="size-5 rounded-full bg-background transition-transform group-data-[state=on]:translate-x-5"
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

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

      <p className="text-xs text-muted-foreground">
        Perubahan belum tersimpan. Pencatatan ke server menunggu backend auth
        (WBS 1.8) dan versi dokumen yang disetujui.
      </p>

      <Button variant="outline" className="w-fit" disabled>
        Simpan perubahan (menunggu WBS 1.8)
      </Button>
    </div>
  );
}