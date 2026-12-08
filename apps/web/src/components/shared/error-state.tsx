"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  description?: string;
  requestId?: string;
  onRetry?: () => void;
}

/** Accessible error state with optional retry action and safe request reference. */
export function ErrorState({
  title = "Gagal memuat data",
  description = "Terjadi kendala saat mengambil data. Silakan coba beberapa saat lagi.",
  requestId,
  onRetry,
}: ErrorStateProps) {
  return (
    <Alert variant="destructive" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription className="text-foreground/80">
            {description}
          </AlertDescription>
          {requestId ? (
            <p className="text-xs text-muted-foreground">
              Kode rujukan: {requestId}
            </p>
          ) : null}
        </div>
      </div>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="shrink-0"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Coba lagi
        </Button>
      ) : null}
    </Alert>
  );
}
