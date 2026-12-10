"use client";

import Link from "next/link";
import { AlertCircle, Clock, Compass, RotateCcw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getDisplayRequestId, type ErrorUiTone } from "@/lib/api/error-copy";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  description?: string;
  eyebrow?: string;
  tone?: ErrorUiTone;
  requestId?: string;
  onRetry?: () => void;
  secondaryAction?: {
    label: string;
    href: string;
  };
}

/** Accessible inline error/unavailable block with filtered request reference and 44px actions. */
export function ErrorState({
  title = "Bagian ini belum bisa dimuat",
  description = "Terjadi kendala saat mengambil data dari layanan Pulih. Silakan coba muat ulang beberapa saat lagi.",
  eyebrow,
  tone = "destructive",
  requestId,
  onRetry,
  secondaryAction,
}: ErrorStateProps) {
  const safeRequestId = getDisplayRequestId(requestId);
  const actions =
    onRetry || secondaryAction ? (
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:shrink-0">
        {onRetry ? (
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            className="w-full sm:w-auto"
          >
            <RotateCcw
              className="h-4 w-4 motion-reduce:animate-none motion-reduce:transition-none"
              aria-hidden="true"
            />
            Coba lagi
          </Button>
        ) : null}
        {secondaryAction ? (
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href={secondaryAction.href}>{secondaryAction.label}</Link>
          </Button>
        ) : null}
      </div>
    ) : null;

  if (tone === "neutral") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="relative flex w-full flex-col gap-3 rounded-lg border border-border border-l-4 border-l-primary bg-card p-4 text-sm text-foreground sm:flex-row sm:items-start sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <Compass
            className="mt-0.5 h-5 w-5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1">
            {eyebrow ? (
              <span className="text-xs font-medium text-primary">
                {eyebrow}
              </span>
            ) : null}
            <h3 className="font-medium leading-none tracking-tight text-foreground">
              {title}
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
            {safeRequestId ? (
              <p className="text-xs text-muted-foreground">
                Kode rujukan: {safeRequestId}
              </p>
            ) : null}
          </div>
        </div>
        {actions}
      </div>
    );
  }

  const isWarm = tone === "warm";
  const Icon = isWarm ? Clock : AlertCircle;

  return (
    <Alert
      variant={isWarm ? "muted" : "destructive"}
      className={cn(
        "flex flex-col gap-3 border-l-4 sm:flex-row sm:items-start sm:justify-between",
        isWarm
          ? "border-border border-l-warm-cta bg-muted text-foreground"
          : "border-destructive/40 border-l-destructive bg-card text-destructive",
      )}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={cn(
            "mt-0.5 h-5 w-5 shrink-0",
            isWarm ? "text-warm-cta" : "text-destructive",
          )}
          aria-hidden="true"
        />
        <div className="flex flex-col gap-1">
          {eyebrow ? (
            <span
              className={cn(
                "text-xs font-medium",
                isWarm ? "text-warm-cta" : "text-destructive",
              )}
            >
              {eyebrow}
            </span>
          ) : null}
          <AlertTitle className={isWarm ? "text-foreground" : undefined}>
            {title}
          </AlertTitle>
          <AlertDescription
            className={isWarm ? "text-muted-foreground opacity-100" : "text-foreground/80 opacity-100"}
          >
            {description}
          </AlertDescription>
          {safeRequestId ? (
            <p className="text-xs text-muted-foreground">
              Kode rujukan: {safeRequestId}
            </p>
          ) : null}
        </div>
      </div>
      {actions}
    </Alert>
  );
}
