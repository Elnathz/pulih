import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Quiet structural label above a section heading.
 * Sentence-case and untracked so labels stay calm and editorial.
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
        "text-xs font-semibold text-warm-cta",
        className,
      )}
    >
      {children}
    </p>
  );
}
