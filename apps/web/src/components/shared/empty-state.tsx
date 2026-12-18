import * as React from "react";
import { LottieAnimation } from "@/components/shared/lottie-animation";
import pulihEmptyCalm from "@/components/shared/lottie-assets/pulih-empty-calm.json";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

/** Consistent empty state container with text label, never color-only. */
export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center shadow-[var(--card-shadow)]",
        className,
      )}
    >
      {icon ? (
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {icon}
        </div>
      ) : (
        <LottieAnimation
          animationData={pulihEmptyCalm}
          loop={false}
          staticFrame={120}
          className="size-16"
        />
      )}
      <div className="flex max-w-md flex-col gap-1">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
