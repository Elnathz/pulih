import type { Metadata } from "next";
import { NotificationList } from "@/features/notifications/notification-list";

export const metadata: Metadata = {
  title: "Notifikasi | Pulih",
  robots: { index: false, follow: false },
};

/**
 * Neutral in-app inbox (`WBS 5.5`). Protected route: the API scopes every row
 * to the caller's own profile, so the page never needs an id in the URL.
 */
export default function NotifikasiPage() {
  return <NotificationList />;
}
