/**
 * UI role vocabulary. Deliberately separate from the backend `roles[]` on
 * `UserProfile`: the shell only needs to know which navigation set to render.
 * Authorization stays in the API (AGENTS 0.5, TDD 3.1).
 */
export type AppRole =
  | "guest"
  | "user"
  | "partner"
  | "professional"
  | "moderator"
  | "admin";

/** Maps the backend role list onto the shell vocabulary, highest privilege wins. */
export function roleFromBackendRoles(roles: readonly string[]): AppRole {
  const upper = roles.map((role) => role.toUpperCase());
  if (upper.includes("ADMIN")) return "admin";
  if (upper.includes("MODERATOR")) return "moderator";
  if (upper.includes("PROFESSIONAL")) return "professional";
  if (upper.includes("PARTNER")) return "partner";
  if (upper.includes("USER")) return "user";
  return "guest";
}