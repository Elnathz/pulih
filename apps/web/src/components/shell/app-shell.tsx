"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import type { UserProfile } from "@pulih/contracts";
import { HelpCta } from "@/components/shared/help-cta";
import { PulihMark } from "@/components/shared/pulih-mark";
import { SectionLabel } from "@/components/shared/section-label";
import { NavIcon } from "@/components/shell/nav-icon";
import { SessionControls } from "@/features/auth/session-controls";
import { useKaryaImage } from "@/features/karya/karya-image";
import { partnerOrganizationName } from "@/features/karya/constants";
import { usePartnerProfile } from "@/features/karya/partner/partner-api";
import { useSession } from "@/features/auth/use-session";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { apiRequest } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AppRole } from "@/lib/roles";
import {
  getCrossWorkspaceNavItems,
  getMobilePrimaryNav,
  getNavItemsForRole,
  getRoleDisplayLabel,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";

interface AppShellProps {
  role: AppRole;
  workspaceTitle: string;
  children: React.ReactNode;
}

// Reads backend pseudonym from GET /me; role prop selects UI navigation only.
function useShellProfile() {
  const { userId, loading } = useSession();
  const query = useQuery({
    queryKey: queryKeys.me(userId ?? "anonymous"),
    enabled: Boolean(userId),
    queryFn: async () => {
      const supabase = getSupabaseBrowserClient();
      const token = supabase
        ? (await supabase.auth.getSession()).data.session?.access_token
        : undefined;
      const response = await apiRequest<UserProfile>("/me", {
        accessToken: token ?? undefined,
      });
      return response.data;
    },
  });
  return { profile: query.data ?? null, signedIn: Boolean(userId), loading, userId };
}

// Shared role-aware application shell (desktop sidebar + mobile 360px bottom nav).
export function AppShell({ role, workspaceTitle, children }: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const { profile, signedIn, loading, userId } = useShellProfile();
  const partnerProfile = usePartnerProfile(userId, role === "partner");
  const partner = role === "partner" ? partnerProfile.data : null;
  const organization = partner ? partnerOrganizationName(partner) : null;
  const logo = useKaryaImage("/partner/profile/logo", userId, Boolean(partner?.hasLogo));
  const pseudonym = profile?.username ?? null;

  const navItems = React.useMemo(() => getNavItemsForRole(role), [role]);
  const mobilePrimary = React.useMemo(() => getMobilePrimaryNav(role), [role]);
  const crossWorkspace = React.useMemo(
    () => getCrossWorkspaceNavItems(profile?.roles ?? [], role),
    [profile?.roles, role],
  );
  const mobileNavOverflow = React.useMemo(() => {
    const primaryHrefs = new Set(mobilePrimary.map((item) => item.href));
    return navItems.filter((item) => !primaryHrefs.has(item.href));
  }, [navItems, mobilePrimary]);
  const mobileCrossOverflow = React.useMemo(() => {
    const primaryHrefs = new Set(mobilePrimary.map((item) => item.href));
    return crossWorkspace.filter((item) => !primaryHrefs.has(item.href));
  }, [crossWorkspace, mobilePrimary]);
  const hasMobileOverflow =
    mobileNavOverflow.length > 0 || mobileCrossOverflow.length > 0;

  const roleLabel = getRoleDisplayLabel(role);
  const mobileSlotCount = mobilePrimary.length + 1;
  const mobileGridClass =
    mobileSlotCount <= 2
      ? "grid-cols-2"
      : mobileSlotCount === 3
        ? "grid-cols-3"
        : mobileSlotCount === 4
          ? "grid-cols-4"
          : "grid-cols-5";

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <aside
        aria-label="Navigasi samping"
        className="hidden w-64 shrink-0 flex-col justify-between gap-3 border-r border-border bg-card px-3.5 py-3 md:sticky md:top-0 md:flex md:h-dvh md:overflow-y-auto md:overscroll-contain"
      >
        <div className="flex shrink-0 flex-col gap-2.5">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-2.5 rounded-md px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <PulihMark className="size-7" />
            <span className="text-lg font-bold tracking-tight text-primary">
              Pulih
            </span>
          </Link>

          {role === "partner" ? (
            <div className="flex min-w-0 items-center gap-2.5 rounded-lg border border-border bg-muted/55 px-2.5 py-2">
              {logo ? <Image src={logo} alt="" width={34} height={34} unoptimized referrerPolicy="no-referrer" className="size-8 shrink-0 rounded-md bg-card object-contain" /> : (
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-xs font-semibold text-primary">
                {organization?.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase() || "M"}
              </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{organization ?? "Mitra Karya"}</p>
                {organization && <p className="text-xs text-muted-foreground">Mitra Karya</p>}
              </div>
            </div>
          ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/70 px-3 py-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium leading-tight text-muted-foreground">
                {workspaceTitle}
              </p>
              <p className="truncate text-xs font-semibold leading-snug text-foreground">
                {pseudonym ? `@${pseudonym}` : signedIn ? "Sesi aktif" : "Tamu"}
              </p>
            </div>
            <Badge variant="outline" className="shrink-0 bg-card text-[11px]">
              {roleLabel}
            </Badge>
          </div>

          )}

          <nav aria-label="Menu workspace" className="flex flex-col gap-0.5">
            {navItems.map((item, index) => {
              const prevSection = index > 0 ? navItems[index - 1]?.section : undefined;
              const showGroupLabel = Boolean(
                item.section && item.section !== prevSection,
              );
              const showDivider = Boolean(
                index > 0 && !showGroupLabel && item.section !== prevSection,
              );
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" &&
                  item.href !== "/karya" &&
                  pathname.startsWith(`${item.href}/`));
              return (
                <React.Fragment key={item.href}>
                  {showGroupLabel ? (
                    <p
                      className={cn(
                        "px-3 pb-0.5 text-[11px] font-semibold text-muted-foreground/90",
                        index > 0 ? "mt-2 border-t border-border/60 pt-2" : "pt-0.5",
                      )}
                    >
                      {item.section}
                    </p>
                  ) : showDivider ? (
                    <div
                      aria-hidden="true"
                      className="my-1 border-t border-border/60"
                    />
                  ) : null}
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-9 items-center gap-3 rounded-xl px-3 text-sm transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      active
                        ? "bg-primary font-semibold text-primary-foreground shadow-[var(--control-shadow)]"
                        : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <NavIcon iconKey={item.iconKey} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </React.Fragment>
              );
            })}
          </nav>

          {crossWorkspace.length > 0 ? (
            <nav
              aria-label="Workspace lain"
              className="flex flex-col gap-0.5 border-t border-border/60 pt-2"
            >
              <SectionLabel className="px-3 pb-0.5">Workspace lain</SectionLabel>
              {crossWorkspace.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-9 items-center gap-3 rounded-xl px-3 text-sm transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      active
                        ? "bg-primary font-semibold text-primary-foreground shadow-[var(--control-shadow)]"
                        : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <NavIcon iconKey={item.iconKey} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col gap-1.5 border-t border-border/80 pt-2.5">
          <Link
            href="/bantuan"
            className="flex h-9 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-[background-color,color] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <NavIcon iconKey="heart" className="h-4 w-4 shrink-0" />
            <span>Bantuan Resmi</span>
          </Link>
          <SessionControls
            pseudonym={pseudonym}
            signedIn={signedIn}
            loading={loading}
            hideIdentity
          />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-xs">
          <div className="flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-md text-base font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
              >
                <PulihMark className="size-6" />
                <span>Pulih</span>
              </Link>
              <span className="text-muted-foreground/70 md:hidden" aria-hidden="true">
                /
              </span>
              <span className="truncate text-sm font-medium text-muted-foreground sm:text-base sm:font-semibold sm:text-foreground">
                {organization ?? workspaceTitle}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <HelpCta
                label="Butuh Jeda"
                className="min-h-11 whitespace-nowrap rounded-full px-4 text-xs sm:px-5 sm:text-sm"
              />
            </div>
          </div>
        </header>

        <main className="w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 md:py-7 md:pb-10 lg:px-8">
          <div key={pathname} className="workspace-enter">
            {children}
          </div>
        </main>
      </div>

      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xs md:hidden"
      >
        <div className={cn("grid items-stretch", mobileGridClass)}>
          {mobilePrimary.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                item.href !== "/karya" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
                  active
                    ? "font-semibold text-primary"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-transparent",
                  )}
                >
                  <NavIcon iconKey={item.iconKey} className="h-4 w-4" />
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}

          {hasMobileOverflow ? (
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu lainnya"
                  className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                >
                  <span className="flex h-7 w-11 items-center justify-center rounded-full">
                    <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>Lainnya</span>
                </button>
              </SheetTrigger>
              <SheetContent side="bottom" className="max-h-[82dvh] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Menu {roleLabel}</SheetTitle>
                  <SheetDescription>
                    Navigasi tambahan untuk akunmu, termasuk workspace lain yang
                    boleh diakses.
                  </SheetDescription>
                </SheetHeader>
                <nav aria-label="Menu tambahan mobile" className="mt-2 flex flex-col gap-1">
                  {mobileNavOverflow.map((item) => {
                    const active =
                      pathname === item.href ||
                      (item.href !== "/dashboard" &&
                        item.href !== "/karya" &&
                        pathname.startsWith(`${item.href}/`));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          active
                            ? "bg-primary font-semibold text-primary-foreground"
                            : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <NavIcon iconKey={item.iconKey} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}

                  {mobileCrossOverflow.length > 0 ? (
                    <div className="mt-2 flex flex-col gap-1 border-t border-border pt-3">
                      <SectionLabel className="px-3 pb-0.5">
                        Workspace lain
                      </SectionLabel>
                      {mobileCrossOverflow.map((item) => {
                        const active = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setDrawerOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                              active
                                ? "bg-primary font-semibold text-primary-foreground"
                                : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                            )}
                          >
                            <NavIcon iconKey={item.iconKey} />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : null}

                  <div className="mt-2 flex flex-col gap-1 border-t border-border pt-3">
                    <Link
                      href="/bantuan"
                      onClick={() => setDrawerOpen(false)}
                      className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-[background-color,color] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <NavIcon iconKey="heart" />
                      <span>Bantuan Resmi</span>
                    </Link>
                    <div className="pt-2">
                      <SessionControls pseudonym={pseudonym} signedIn={signedIn} loading={loading} compact />
                    </div>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          ) : (
            <Link
              href="/bantuan"
              className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-full">
                <NavIcon iconKey="heart" className="h-4 w-4" />
              </span>
              <span>Bantuan</span>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
