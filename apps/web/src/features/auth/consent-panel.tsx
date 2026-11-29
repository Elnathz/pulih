"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./confirm-dialog";
import { CONSENT_PURPOSES } from "./schema";

type ConsentState = Record<string, boolean>;

/**
 * Consent toggles per TDD 3.3. Turning a purpose off is gated by a dialog
 * because revocation stops future sharing; it never deletes past data.
 * ponytail: in-memory state until POST /me/consents (WBS 1.8); swap for a
 * TanStack Query mutation then.
 */
export function ConsentPanel() {
  const [state, setState] = React.useState<ConsentState>(() =>
    Object.fromEntries(CONSENT_PURPOSES.map((item) => [item.purpose, false])),
  );
  const [pendingRevoke, setPendingRevoke] = React.useState<string | null>(null);

  const pendingItem = CONSENT_PURPOSES.find(
    (item) => item.purpose === pendingRevoke,
  );

  function requestChange(purpose: string, next: boolean) {
    if (!next) {
      setPendingRevoke(purpose);
      return;
    }
    setState((prev) => ({ ...prev, [purpose]: true }));
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border">
        {CONSENT_PURPOSES.map((item) => {
          const granted = state[item.purpose];
          const inputId = `consent-${item.purpose}`;
          const labelId = `${inputId}-label`;
          return (
            <li
              key={item.purpose}
              className="flex items-center justify-between gap-4 py-3"
            >
              <span id={labelId} className="text-sm text-foreground">
                {item.label}
              </span>
              <button
                id={inputId}
                type="button"
                role="switch"
                aria-checked={granted}
                aria-labelledby={labelId}
                onClick={() => requestChange(item.purpose, !granted)}
                data-state={granted ? "on" : "off"}
                className="inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-border bg-muted px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=on]:bg-primary"
              >
                <span className="sr-only">
                  {granted ? "Diberikan" : "Dicabut"}
                </span>
                <span
                  aria-hidden="true"
                  className="size-5 rounded-full bg-background transition-transform data-[state=on]:translate-x-5"
                />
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
          if (pendingRevoke) {
            setState((prev) => ({ ...prev, [pendingRevoke]: false }));
          }
        }}
      />

      <Button variant="outline" className="w-fit" disabled>
        Simpan perubahan (menunggu WBS 1.8)
      </Button>
    </div>
  );
}