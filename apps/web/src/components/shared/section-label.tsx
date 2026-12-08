import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Small structural label above a section heading (Figma public frames).
 * Kept quiet: muted, one step smaller than body, sentence case is uppercased by
 * CSS only for the catalog labels that really are a sequence.
 */
export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}
