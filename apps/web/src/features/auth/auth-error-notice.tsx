import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Inline failure notice for an auth form. Replaces `AuthBackendNotice`, which
 * said "backend not active yet" — that is no longer true after WBS 1.8+1.9.
 */
export function AuthErrorNotice({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <AlertDescription>{message}</AlertDescription>
      </div>
    </Alert>
  );
}