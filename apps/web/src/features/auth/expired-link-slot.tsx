"use client";

import { AlertTriangle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ExpiredLinkSlotProps {
  title?: string;
  message: string;
}

/**
 * Reads `?tautan=kedaluwarsa` client-side so auth pages stay static.
 * Must be rendered inside a `<Suspense>` boundary.
 */
export function ExpiredLinkSlot({
  title = "Tautan tidak berlaku",
  message,
}: ExpiredLinkSlotProps) {
  const tautan = useSearchParams().get("tautan");
  if (tautan !== "kedaluwarsa") return null;

  return (
    <Alert variant="destructive">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </div>
      </div>
    </Alert>
  );
}
