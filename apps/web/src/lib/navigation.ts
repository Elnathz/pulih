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
  | "profile"
  | "shield-alert"
  | "shield-check";

export interface NavItem {
  label: string;
  workspaceLabel?: string;
  href: string;
  iconKey: NavIconKey;
  roles: readonly AppRole[];
  primaryMobile?: boolean;
  badge?: string;
  section?: string;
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
    label: "Lapor Judol",
    href: "/lapor",
    iconKey: "shield-alert",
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
];

export const WORKSPACE_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Beranda",
    href: "/dashboard",
    iconKey: "dashboard",
    roles: ["user"],
    primaryMobile: true,
    section: "Pemulihan",
  },
  {
    label: "Nyala",
    href: "/check-in",
    iconKey: "flame",
    roles: ["user"],
    primaryMobile: true,
    section: "Pemulihan",
  },
  {
    label: "Ruang Cerita",
    href: "/cerita",
    iconKey: "message",
    roles: ["user"],
    section: "Pemulihan",
  },
  {
    label: "Karya",
    href: "/karya",
    iconKey: "briefcase",
    roles: ["user"],
    primaryMobile: true,
    section: "Ekonomi",
  },
  {
    label: "Tugas Saya",
    href: "/karya/saya",
    iconKey: "folder",
    roles: ["user"],
    section: "Ekonomi",
  },
  {
    label: "Keuangan",
    href: "/keuangan",
    iconKey: "wallet",
    roles: ["user"],
    primaryMobile: true,
    section: "Ekonomi",
  },
  {
    label: "Konsultasi",
    href: "/konsultasi",
    iconKey: "stethoscope",
    roles: ["user"],
    section: "Dukungan",
  },
  {
    label: "Laporan Saya",
    href: "/laporan-saya",
    iconKey: "clipboard",
    roles: ["user"],
    section: "Dukungan",
  },
  {
    label: "Notifikasi",
    href: "/notifikasi",
    iconKey: "bell",
    roles: ["user"],
    section: "Dukungan",
  },
  {
    label: "Dashboard",
    workspaceLabel: "Workspace Mitra",
    href: "/partner",
    iconKey: "home",
    roles: ["partner"],
    primaryMobile: true,
  },
  {
    label: "Pekerjaan",
    href: "/partner/pekerjaan",
    iconKey: "briefcase",
    roles: ["partner"],
    primaryMobile: true,
  },
  {
    label: "Hasil masuk",
    href: "/partner/hasil-masuk",
    iconKey: "clipboard",
    roles: ["partner"],
    primaryMobile: true,
  },
  {
    label: "Chat",
    href: "/partner/chat",
    iconKey: "message",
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
    label: "Panel Admin",
    href: "/admin",
    iconKey: "shield-check",
    roles: ["admin"],
    primaryMobile: true,
  },
  {
    label: "Pusat Moderasi",
    href: "/admin/moderasi",
    iconKey: "shield-alert",
    roles: ["admin"],
    primaryMobile: true,
  },
  {
    label: "Profil",
    href: "/profil",
    iconKey: "profile",
    roles: ["user"],
  },
  {
    label: "Pengaturan",
    href: "/pengaturan",
    iconKey: "settings",
    roles: ["user"],
  },
  {
    label: "Pengaturan",
    href: "/partner/pengaturan",
    iconKey: "settings",
    roles: ["partner"],
  },
  {
    label: "Pengaturan",
    href: "/professional/pengaturan",
    iconKey: "settings",
    roles: ["professional"],
  },
  {
    label: "Pengaturan",
    href: "/admin/pengaturan",
    iconKey: "settings",
    roles: ["admin"],
  },
];

/** Return workspace navigation items permitted for the given role. */
export function getNavItemsForRole(role: AppRole): NavItem[] {
  if (role === "guest") {
    return [...PUBLIC_NAV_ITEMS];
  }
  return WORKSPACE_NAV_ITEMS.filter((item) => item.roles.includes(role));
}

/**
 * Workspace entry points a signed-in account may open from the shell it is
 * currently in. An admin signs in as `USER` and lands in the user shell, so
 * `/admin` must come from the real `profile.roles` instead of
 * the static route role (Issue #101). This only decides what the menu shows;
 * the API re-checks every role (AGENTS 0.5).
 */
const CROSS_WORKSPACE_HREFS: readonly string[] = [
  "/dashboard",
  "/partner",
  "/professional",
  "/admin",
];

const EXACT_WORKSPACE_HREFS = new Set(["/admin", "/dashboard", "/karya", "/partner", "/professional"]);

export function isWorkspaceNavActive(pathname: string, href: string): boolean {
  return pathname === href || (!EXACT_WORKSPACE_HREFS.has(href) && pathname.startsWith(`${href}/`));
}

export function getCrossWorkspaceNavItems(
  backendRoles: readonly string[],
  currentRole: AppRole,
): NavItem[] {
  if (currentRole === "guest") return [];
  const owned = new Set(backendRoles.map((role) => role.toLowerCase()));
  return WORKSPACE_NAV_ITEMS.filter(
    (item) =>
      CROSS_WORKSPACE_HREFS.includes(item.href) &&
      !item.roles.includes(currentRole) &&
      item.roles.some((role) => owned.has(role)),
  ).map((item) => item.workspaceLabel ? { ...item, label: item.workspaceLabel } : item);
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
    admin: "Admin",
  };
  return labels[role];
}
