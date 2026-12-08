import * as React from "react";
import { cn } from "@/lib/utils";

export interface FieldMessageProps
  extends React.HTMLAttributes<HTMLParagraphElement> {
  /** Set when the text describes an error, so AT announces it with the field. */
  invalid?: boolean;
}

/**
 * Hint or error text under a form field. Pass the same `id` to the field's
 * `aria-describedby` and set `aria-invalid` on the field when `invalid`.
 */
export function FieldMessage({
  className,
  invalid,
  ...props
}: FieldMessageProps) {
  return (
    <p
      className={cn(
        "text-xs",
        invalid ? "text-destructive" : "text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}