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
import { PUBLIC_NAV_ITEMS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const session = useSession();
  const signedIn = session.status === "masuk";

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur-xs">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-md focus:bg-primary focus:px-4 focus:text-sm focus:font-medium focus:text-primary-foreground focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Langsung ke konten utama
      </a>
      <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <PulihMark className="size-8" />
          <span className="text-2xl font-semibold tracking-tight text-primary">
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
              <Link href="/dashboard">Buka Dashboard</Link>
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
            className="min-h-11 whitespace-nowrap rounded-full px-4 text-xs sm:px-5 sm:text-sm"
          />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="min-h-11 min-w-11 lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Menu Pulih</SheetTitle>
                <SheetDescription>
                  Akses fitur, artikel edukasi, bantuan resmi, dan akun.
                </SheetDescription>
              </SheetHeader>
              <nav aria-label="Menu mobile publik" className="flex flex-col">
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
                        "flex min-h-11 items-center border-b border-border px-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "font-semibold text-primary"
                          : "font-medium text-muted-foreground",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <Link
                  href="/skrining"
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center border-b border-border px-1 text-sm font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Kenali Diri (Anonim)
                </Link>
              </nav>
              <div className="mt-6 flex flex-col gap-2">
                {session.loading ? (
                  <span
                    className="h-11 w-full animate-pulse rounded-md bg-muted motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : signedIn ? (
                  <Button asChild className="w-full">
                    <Link href="/dashboard" onClick={() => setOpen(false)}>
                      Buka Dashboard
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild className="w-full">
                      <Link href="/login" onClick={() => setOpen(false)}>
                        Masuk
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="w-full">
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
    </header>
  );
}
