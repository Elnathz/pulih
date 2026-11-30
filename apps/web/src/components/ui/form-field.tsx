import * as React from "react";
import { FieldMessage } from "@/components/ui/field-message";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  /** Must match the `id` of the control passed as `children`. */
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Label + control + hint/error wiring. Generates the ids the control needs:
 * `hintId` and `errorId` expose them for `aria-describedby`.
 */
export function FormField({
  id,
  label,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint ? (
        <FieldMessage id={hintId} aria-live="polite">
          {hint}
        </FieldMessage>
      ) : null}
      {error ? (
        <FieldMessage id={errorId} invalid role="alert">
          {error}
        </FieldMessage>
      ) : null}
    </div>
  );
}

export function describedBy(...ids: Array<string | undefined>) {
  const joined = ids.filter(Boolean).join(" ");
  return joined.length > 0 ? joined : undefined;
}