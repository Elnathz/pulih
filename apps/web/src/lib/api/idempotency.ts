"use client";

import { useRef } from "react";

/**
 * Holds one `Idempotency-Key` per submit attempt so a retry (react-query retry,
 * double click, or user resubmit after a network error) reuses the same key
 * instead of minting a new one (AGENTS 7.5, review PR #40). The key is scoped by
 * a signature of the payload, so editing the form produces a fresh key while an
 * unchanged payload keeps its key. Call `reset` after success.
 */
export function useIdempotencyKeys() {
  const held = useRef<{ signature: string; key: string } | null>(null);

  return {
    keyFor(signature: string): string {
      if (held.current && held.current.signature === signature) {
        return held.current.key;
      }
      const key = crypto.randomUUID();
      held.current = { signature, key };
      return key;
    },
    reset(): void {
      held.current = null;
    },
  };
}
