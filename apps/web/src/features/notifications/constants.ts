import type { components } from "@pulih/contracts";

/**
 * `WBS 5.5` notification types come from the generated OpenAPI schema so the
 * inbox cannot drift from `apps/api/src/modules/notifications/notifications.dto.ts`.
 */
export type NotificationItem = components["schemas"]["NotificationItemDto"];
export type NotificationType = NotificationItem["type"];
export type NotificationListMeta =
  components["schemas"]["NotificationListMetaDto"];
export type NotificationReadAll = components["schemas"]["NotificationReadAllDto"];

/** API caps `limit` at 50 with 20 as the default (TDD 6.2). */
export const NOTIFICATION_PAGE_SIZE = 20;

/**
 * Only same-origin paths become links. The API already constrains the column
 * with `notifications_action_href_rel_chk CHECK (action_href LIKE '/%')`, but
 * `//host` and `/\host` also start with a slash and would leave the app, so the
 * client rejects them as well instead of trusting the row blindly.
 *
 * Control characters are rejected too: the WHATWG URL parser strips tabs and
 * newlines before parsing, so `"/\t/evil.example"` would resolve to
 * `//evil.example` and leave the app even though it starts with `/` and no
 * backslash.
 */
export function safeNotificationHref(href: string | null): string | null {
  if (!href) return null;
  if (!href.startsWith("/")) return null;
  if (href.startsWith("//") || href.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(href)) return null;
  return href;
}
