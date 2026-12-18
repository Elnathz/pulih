"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { HelpCta } from "@/components/shared/help-cta";
import { PulihMark } from "@/components/shared/pulih-mark";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useSession } from "@/features/auth/use-session";
import type { UserProfile } from "@pulih/contracts";
import { apiRequest } from "@/lib/api/client";
import { PUBLIC_NAV_ITEMS } from "@/lib/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { resolveDefaultHomeForRoles } from "@/lib/supabase/redirect";
import { cn } from "@/lib/utils";

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [resolvedHome, setResolvedHome] = React.useState<{
    userId: string;
    href: string;
  } | null>(null);
  const progressRef = React.useRef<HTMLSpanElement | null>(null);
  const session = useSession();
  const signedIn = session.status === "masuk";
  const homeHref =
    signedIn && session.userId && resolvedHome?.userId === session.userId
      ? resolvedHome.href
      : "/dashboard";

  React.useEffect(() => {
    const userId = session.userId;
    if (!signedIn || !userId) return;
    let active = true;
    async function loadHomeHref(currentUserId: string) {
      try {
        const supabase = getSupabaseBrowserClient();
        const token = supabase
          ? (await supabase.auth.getSession()).data.session?.access_token
          : undefined;
        if (!token) return;
        const me = await apiRequest<UserProfile>("/me", { accessToken: token });
        if (active) {
          setResolvedHome({
            userId: currentUserId,
            href: resolveDefaultHomeForRoles(me.data.roles),
          });
        }
      } catch {
        // Keep /dashboard fallback if profile lookup is unavailable.
      }
    }
    void loadHomeHref(userId);
    return () => {
      active = false;
    };
  }, [signedIn, session.userId]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const bar = progressRef.current;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const isScrolled = window.scrollY > 20;
      setScrolled((prev) => (prev === isScrolled ? prev : isScrolled));
      if (!bar || reducedMotion) return;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        maxScroll > 40 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-200",
        scrolled
          ? "border-border/80 bg-background/92 shadow-[var(--card-elevated-shadow)] backdrop-blur-md"
          : "border-transparent bg-background/80 backdrop-blur-xs",
      )}
    >
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-md focus:bg-primary focus:px-4 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Langsung ke konten utama
      </a>
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-2 px-4 sm:h-[72px] sm:gap-4 sm:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:gap-3"
        >
          <PulihMark className="size-7 sm:size-8" />
          <span className="text-lg font-semibold tracking-tight text-primary sm:text-2xl">
            Pulih
          </span>
        </Link>

        <nav aria-label="Navigasi publik" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-0.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-primary font-semibold text-primary"
                    : "border-transparent font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {session.loading ? (
            <span
              className="hidden h-11 w-28 animate-pulse rounded-full bg-muted motion-reduce:animate-none lg:block"
              aria-hidden="true"
            />
          ) : signedIn ? (
            <Button
              asChild
              variant="outline"
              className="hidden min-h-11 rounded-full bg-card px-4 font-medium text-foreground hover:bg-muted lg:inline-flex"
            >
              <Link href={homeHref}>Buka Dashboard</Link>
            </Button>
          ) : (
            <Button
              asChild
              variant="outline"
              className="hidden min-h-11 rounded-full bg-card px-4 font-medium text-foreground hover:bg-muted lg:inline-flex"
            >
              <Link href="/login">Masuk</Link>
            </Button>
          )}
          <HelpCta
            label="Butuh Jeda"
            className="min-h-11 whitespace-nowrap rounded-full px-3 text-xs sm:px-5 sm:text-sm"
          />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 shrink-0 gap-1.5 rounded-full px-3 text-xs font-semibold lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
                <span>Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="overflow-y-auto pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            >
              <SheetHeader>
                <SheetTitle>Menu Pulih</SheetTitle>
                <SheetDescription>
                  Akses fitur, artikel edukasi, bantuan resmi, dan akun.
                </SheetDescription>
              </SheetHeader>
              <nav aria-label="Menu mobile publik" className="mt-2 flex flex-col gap-1">
                {PUBLIC_NAV_ITEMS.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center rounded-lg px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "bg-primary font-semibold text-primary-foreground"
                          : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <Link
                  href="/skrining"
                  onClick={() => setOpen(false)}
                  aria-current={pathname.startsWith("/skrining") ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-lg px-3 text-sm transition-[background-color,color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    pathname.startsWith("/skrining")
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  Kenali Diri (Anonim)
                </Link>
              </nav>
              <div className="mt-6 flex flex-col gap-2.5 border-t border-border pt-5">
                {session.loading ? (
                  <span
                    className="h-11 w-full animate-pulse rounded-md bg-muted motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : signedIn ? (
                  <Button asChild className="min-h-11 w-full">
                    <Link href={homeHref} onClick={() => setOpen(false)}>
                      Buka Dashboard
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild className="min-h-11 w-full">
                      <Link href="/login" onClick={() => setOpen(false)}>
                        Masuk
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="min-h-11 w-full">
                      <Link href="/register" onClick={() => setOpen(false)}>
                        Daftar Akun
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <span
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-primary/75 will-change-transform motion-reduce:hidden"
      />
    </header>
  );
}
