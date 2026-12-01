import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ApiFieldError } from "@pulih/contracts";

/** Server field messages longer than this are dropped rather than rendered. */
const MAX_MESSAGE_LENGTH = 200;

/**
 * Maps `ApiFieldError[]` from `error.fields` (TDD 6.1) onto react-hook-form.
 *
 * `allowed` is the form's own field list. Anything outside it is dropped:
 * the server decides which field names exist, and `forbidNonWhitelisted`
 * rejections must not create phantom fields in the form state.
 *
 * Later entries win, so a field reported twice shows the server's last word.
 * Returns the number of errors applied, for callers that want to fall back to
 * a general notice when nothing matched.
 */
export function applyFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fields: readonly ApiFieldError[] | undefined,
  allowed: readonly Path<T>[],
  aliases?: Readonly<Record<string, Path<T>>>,
): number {
  if (!fields?.length) return 0;
  const allowedSet = new Set<string>(allowed);
  let applied = 0;
  for (const field of fields) {
    const target = allowedSet.has(field.field)
      ? (field.field as Path<T>)
      : aliases?.[field.field];
    if (!target || !allowedSet.has(target)) continue;
    const message = field.message.trim();
    if (!message || message.length > MAX_MESSAGE_LENGTH) continue;
    setError(target, { type: "server", message });
    applied += 1;
  }
  return applied;
}