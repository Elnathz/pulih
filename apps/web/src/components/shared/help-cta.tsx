import Link from "next/link";
import { LifeBuoy } from "lucide-react";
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
    <Button asChild variant={variant} className={cn(className)}>
      <Link href={href}>
        <LifeBuoy className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
      </Link>
    </Button>
  );
}
