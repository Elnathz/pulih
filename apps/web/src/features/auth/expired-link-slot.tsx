"use client";

import { AlertTriangle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ExpiredLinkSlotProps {
  /** Title for `?tautan=kedaluwarsa`. */
  title?: string;
  /** Message for `?tautan=kedaluwarsa`. */
  message: string;
  /** Title for `?tautan=tidak-lengkap`; falls back to `title` when omitted. */
  incompleteTitle?: string;
  /** Message for `?tautan=tidak-lengkap`; falls back to `message` when omitted. */
  incompleteMessage?: string;
}

const MARKERS = {
  kedaluwarsa: { title: "Tautan tidak berlaku" },
  "tidak-lengkap": { title: "Tautan belum lengkap" },
} as const;

type Marker = keyof typeof MARKERS;

function isMarker(value: string | null): value is Marker {
  return value !== null && value in MARKERS;
}

/**
 * Reads `?tautan=` client-side so auth pages stay static.
 * Must be rendered inside a `<Suspense>` boundary.
 *
 * Two markers exist because they need different recovery (issue #44):
 * `kedaluwarsa` means the token is dead (resend / sign in instead), while
 * `tidak-lengkap` means the link itself arrived without its parameters.
 */
export function ExpiredLinkSlot({
  title = MARKERS.kedaluwarsa.title,
  message,
  incompleteTitle = MARKERS["tidak-lengkap"].title,
  incompleteMessage,
}: ExpiredLinkSlotProps) {
  const tautan = useSearchParams().get("tautan");
  if (!isMarker(tautan)) return null;

  const isIncomplete = tautan === "tidak-lengkap";

  return (
    <Alert variant="destructive">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <AlertTitle>{isIncomplete ? incompleteTitle : title}</AlertTitle>
          <AlertDescription>
            {isIncomplete ? (incompleteMessage ?? message) : message}
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}
