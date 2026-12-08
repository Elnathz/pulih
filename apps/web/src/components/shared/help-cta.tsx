import Link from "next/link";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HelpCtaProps {
  label?: string;
  href?: string;
  variant?: "default" | "outline";
  className?: string;
}

/**
 * Always-available Jeda entry point in public and app headers.
 * Navigates to /jeda which includes a static API-independent fallback (TDD 7).
 */
export function HelpCta({
  label = "Butuh Jeda",
  href = "/jeda",
  variant = "default",
  className,
}: HelpCtaProps) {
  return (
    <Button
      asChild
      variant={variant}
      className={cn(
        variant === "default" &&
          "bg-warm-cta text-warm-cta-foreground hover:bg-warm-cta/90",
        className,
      )}
    >
      <Link href={href}>
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </Link>
    </Button>
  );
}
