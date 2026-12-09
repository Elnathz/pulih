import type { AppRole } from "@/lib/roles";

export type NavIconKey =
  | "home"
  | "book"
  | "clipboard"
  | "lifebuoy"
  | "heart"
  | "dashboard"
  | "flame"
  | "compass"
  | "message"
  | "briefcase"
  | "folder"
  | "wallet"
  | "stethoscope"
  | "bell"
  | "settings"
  | "shield-alert"
  | "shield-check";

export interface NavItem {
  label: string;
  href: string;
  iconKey: NavIconKey;
  roles: readonly AppRole[];
  primaryMobile?: boolean;
  badge?: string;
}

export const PUBLIC_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Beranda",
    href: "/",
    iconKey: "home",
    roles: ["guest"],
  },
  {
    label: "Fitur",
    href: "/fitur",
    iconKey: "compass",
    roles: ["guest"],
  },
  {
    label: "Artikel",
    href: "/edukasi",
    iconKey: "book",
    roles: ["guest"],
  },
  {
    label: "Bantuan Resmi",
    href: "/bantuan",
    iconKey: "heart",
    roles: ["guest"],
  },
  {
    label: "Lapor Judol",
    href: "/lapor",
    iconKey: "shield-alert",
    roles: ["guest"],
  },
];

export const WORKSPACE_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Beranda",
    href: "/dashboard",
    iconKey: "dashboard",
    roles: ["user"],
    primaryMobile: true,
  },
  {
    label: "Nyala",
    href: "/check-in",
    iconKey: "flame",
    roles: ["user"],
    primaryMobile: true,
  },
  {
    label: "Rencana",
    href: "/recovery",
    iconKey: "compass",
    roles: ["user"],
  },
  {
    label: "Ruang Cerita",
    href: "/cerita",
    iconKey: "message",
    roles: ["user"],
  },
  {
    label: "Karya",
    href: "/karya",
    iconKey: "briefcase",
    roles: ["user"],
    primaryMobile: true,
  },
  {
    label: "Tugas Saya",
    href: "/karya/saya",
    iconKey: "folder",
    roles: ["user"],
  },
  {
    label: "Keuangan",
    href: "/keuangan",
    iconKey: "wallet",
    roles: ["user"],
    primaryMobile: true,
  },
  {
    label: "Konsultasi",
    href: "/konsultasi",
    iconKey: "stethoscope",
    roles: ["user"],
  },
  {
    label: "Laporan Saya",
    href: "/laporan-saya",
    iconKey: "clipboard",
    roles: ["user"],
  },
  {
    label: "Notifikasi",
    href: "/notifikasi",
    iconKey: "bell",
    roles: ["user"],
  },
  {
    label: "Workspace Mitra",
    href: "/partner",
    iconKey: "briefcase",
    roles: ["partner"],
    primaryMobile: true,
  },
  {
    label: "Workspace Profesional",
    href: "/professional",
    iconKey: "stethoscope",
    roles: ["professional"],
    primaryMobile: true,
  },
  {
    label: "Pusat Moderasi",
    href: "/moderation",
    iconKey: "shield-alert",
    roles: ["moderator", "admin"],
    primaryMobile: true,
  },
  {
    label: "Panel Admin",
    href: "/admin",
    iconKey: "shield-check",
    roles: ["admin"],
    primaryMobile: true,
  },
  {
    label: "Pengaturan",
    href: "/pengaturan",
    iconKey: "settings",
    roles: ["user", "partner", "professional", "moderator", "admin"],
  },
];

/** Return workspace navigation items permitted for the given role. */
export function getNavItemsForRole(role: AppRole): NavItem[] {
  if (role === "guest") {
    return [...PUBLIC_NAV_ITEMS];
  }
  return WORKSPACE_NAV_ITEMS.filter((item) => item.roles.includes(role));
}

/** Return up to 4 primary items for mobile 360px bottom navigation (PRD 10.6). */
export function getMobilePrimaryNav(role: AppRole): NavItem[] {
  return getNavItemsForRole(role)
    .filter((item) => item.primaryMobile)
    .slice(0, 4);
}

export function getRoleDisplayLabel(role: AppRole): string {
  const labels: Record<AppRole, string> = {
    guest: "Tamu",
    user: "Pengguna",
    partner: "Mitra Karya",
    professional: "Profesional",
    moderator: "Moderator",
    admin: "Admin",
  };
  return labels[role];
}
