import { redirect } from "next/navigation";

/**
 * `/recovery` has no contract of its own: trigger mapping, daily next steps,
 * `hide_streak`, Nyala, and Jeda access already live on `/dashboard` and
 * `/check-in`, so the IA decision in Issue #107 drops the sidebar entry and
 * forwards this route instead of leaving a `ModuleShellPage` placeholder
 * visible during judging.
 *
 * `redirect()` throws, so no view is rendered here; the session gate still
 * applies because `/recovery` stays in `PROTECTED_PREFIXES`.
 */
export default function RecoveryPlanPage() {
  redirect("/dashboard");
}
