"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Clock, Compass, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { mapApiErrorToUiCopy, type ErrorUiTone } from "@/lib/api/error-copy";
import { cn } from "@/lib/utils";

export type StatusPageContext =
  | "public"
  | "article"
  | "user"
  | "admin"
  | "partner"
  | "professional";

interface ActionTarget {
  label: string;
  href: string;
}

interface NotFoundCopy {
  eyebrow: string;
  title: string;
  description: string;
  primary: ActionTarget;
  secondary: ActionTarget;
  extraLinks?: readonly ActionTarget[];
}

const NOT_FOUND_COPY: Record<StatusPageContext, NotFoundCopy> = {
  public: {
    eyebrow: "Halaman tidak ditemukan",
    title: "Halaman ini tidak tersedia",
    description:
      "Alamat yang dibuka tidak cocok dengan halaman aktif di Pulih, atau sudah dipindahkan. Anda tetap bisa kembali ke beranda atau membuka Jeda kapan saja.",
    primary: { label: "Kembali ke Beranda", href: "/" },
    secondary: { label: "Butuh Jeda", href: "/jeda" },
    extraLinks: [
      { label: "Kenali Judol", href: "/edukasi" },
      { label: "Bantuan Resmi", href: "/bantuan" },
    ],
  },
  article: {
    eyebrow: "Artikel tidak ditemukan",
    title: "Artikel tidak tersedia",
    description:
      "Artikel ini belum terbit, sudah diarsipkan, atau alamatnya salah.",
    primary: { label: "Lihat semua artikel", href: "/edukasi" },
    secondary: { label: "Butuh Jeda", href: "/jeda" },
    extraLinks: [
      { label: "Kembali ke Beranda", href: "/" },
      { label: "Bantuan Resmi", href: "/bantuan" },
    ],
  },
  user: {
    eyebrow: "Halaman tidak ditemukan",
    title: "Halaman ini tidak tersedia",
    description:
      "Tautan yang dibuka mungkin sudah berubah atau fitur tersebut belum diaktifkan. Navigasi di samping tetap bisa dipakai untuk melanjutkan.",
    primary: { label: "Kembali ke Dashboard", href: "/dashboard" },
    secondary: { label: "Butuh Jeda", href: "/jeda" },
  },
  admin: {
    eyebrow: "Rute tidak ditemukan",
    title: "Halaman admin tidak ditemukan",
    description:
      "Alamat ini tidak terdaftar di panel admin atau moderasi. Gunakan menu di samping untuk membuka antrean moderasi, artikel, atau pengaturan.",
    primary: { label: "Kembali ke Panel Admin", href: "/admin" },
    secondary: { label: "Ke Dashboard", href: "/dashboard" },
  },
  partner: {
    eyebrow: "Rute tidak ditemukan",
    title: "Halaman ini tidak tersedia",
    description:
      "Tautan yang dibuka tidak terdaftar di Workspace Mitra. Kembali ke halaman utama mitra untuk mengelola pekerjaan.",
    primary: { label: "Kembali ke Workspace Mitra", href: "/partner" },
    secondary: { label: "Butuh Jeda", href: "/jeda" },
  },
  professional: {
    eyebrow: "Rute tidak ditemukan",
    title: "Halaman ini tidak tersedia",
    description:
      "Tautan yang dibuka tidak terdaftar di Workspace Profesional. Kembali ke jadwal atau halaman konsultasi untuk melanjutkan.",
    primary: { label: "Kembali ke Workspace Profesional", href: "/professional" },
    secondary: { label: "Buka Konsultasi", href: "/konsultasi" },
  },
};

function homeTargetForContext(context: StatusPageContext): ActionTarget {
  if (context === "article") return { label: "Lihat semua artikel", href: "/edukasi" };
  if (context === "user") return { label: "Kembali ke Dashboard", href: "/dashboard" };
  if (context === "admin") return { label: "Kembali ke Panel Admin", href: "/admin" };
  if (context === "partner") return { label: "Kembali ke Workspace Mitra", href: "/partner" };
  if (context === "professional") {
    return { label: "Kembali ke Workspace Profesional", href: "/professional" };
  }
  return { label: "Kembali ke Beranda", href: "/" };
}

const MASCOT_ASSETS = {
  "not-found": {
    src: "/illustrations/pulih-mascot-404.svg",
    width: 532,
    height: 498,
  },
  error: {
    src: "/illustrations/pulih-mascot-error.svg",
    width: 410,
    height: 384,
  },
} as const;

/**
 * Original Pulih vector mascot exported from Figma (`docs/design/ASSETS.md`)
 * with `?` (404) or `!` (error) badge and zero raw HTTP status numbers.
 */
function StatusMascot({
  kind,
  context,
}: {
  kind: "not-found" | "error";
  context: StatusPageContext;
}) {
  const asset = MASCOT_ASSETS[kind];
  return (
    <Image
      src={asset.src}
      alt=""
      width={asset.width}
      height={asset.height}
      unoptimized
      priority
      aria-hidden="true"
      className={cn(
        "h-auto shrink-0 select-none",
        context === "public" || context === "article"
          ? "w-52 sm:w-64 lg:w-[360px] xl:w-[400px]"
          : "w-48 sm:w-56 lg:w-[290px] xl:w-[320px]",
      )}
    />
  );
}

function StatusPageFrame({
  context,
  tone,
  eyebrow,
  title,
  description,
  requestId,
  mascotKind,
  liveRole,
  headingRef,
  extraLinks,
  children,
}: {
  context: StatusPageContext;
  tone: ErrorUiTone;
  eyebrow: string;
  title: string;
  description: string;
  requestId?: string;
  mascotKind: "not-found" | "error";
  liveRole: "status" | "alert";
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  extraLinks?: readonly ActionTarget[];
  children: React.ReactNode;
}) {
  const Icon =
    mascotKind === "not-found"
      ? Compass
      : tone === "warm"
        ? Clock
        : AlertCircle;

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col justify-center px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-16",
        context === "public" || context === "article"
          ? "max-w-5xl"
          : "max-w-4xl",
      )}
    >
      <section
        role={liveRole}
        aria-live={liveRole === "alert" ? "assertive" : "polite"}
        className="flex flex-col items-center gap-7 text-center lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-12 lg:text-left xl:gap-16"
      >
        <div className="flex justify-center lg:justify-start">
          <StatusMascot kind={mascotKind} context={context} />
        </div>

        <div className="flex min-w-0 w-full flex-col items-center gap-5 lg:items-start">
          <div className="flex flex-col items-center gap-3 lg:items-start">
            <Badge
              variant={tone === "neutral" ? "secondary" : "outline"}
              className={cn(
                "gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                tone === "neutral" && "border-0 bg-secondary text-primary",
                tone === "warm" &&
                  "border-warm-cta/30 bg-muted text-warm-cta",
                tone === "destructive" &&
                  "border-destructive/30 bg-card text-destructive",
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{eyebrow}</span>
            </Badge>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-3xl font-bold tracking-tight text-foreground focus:outline-none sm:text-4xl lg:text-[42px] lg:leading-[1.15]"
            >
              {title}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          </div>

          <div className="flex w-full flex-col items-center gap-4 lg:items-start">
            {children}

            {extraLinks && extraLinks.length > 0 ? (
              <nav
                aria-label="Tautan bantuan cepat"
                className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm lg:justify-start"
              >
                {extraLinks.map((item, idx) => (
                  <React.Fragment key={item.href}>
                    {idx > 0 ? (
                      <span
                        aria-hidden="true"
                        className="text-muted-foreground"
                      >
                        ·
                      </span>
                    ) : null}
                    <Link
                      href={item.href}
                      className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {item.label}
                    </Link>
                  </React.Fragment>
                ))}
              </nav>
            ) : null}

            {requestId ? (
              <div className="flex w-full max-w-md flex-col items-center gap-1.5 border-t border-border pt-4 lg:max-w-lg lg:items-start">
                <p className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground lg:justify-start">
                  <span>Kode rujukan: </span>
                  <code className="rounded-md border border-border bg-card px-2.5 py-0.5 font-mono font-semibold text-foreground">
                    {requestId}
                  </code>
                </p>
                <p className="text-xs text-muted-foreground">
                  Sertakan kode ini jika melaporkan kendala ke tim Pulih.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * Shared 404 view aligned with `docs/design/error-and-not-found-states.md`
 * (open canvas matching Figma `473:2`, focuses `<h1>` on mount, keeps `Butuh Jeda` reachable, zero HTTP numbers).
 */
export function NotFoundView({
  context = "public",
}: {
  context?: StatusPageContext;
}) {
  const headingRef = React.useRef<HTMLHeadingElement | null>(null);
  React.useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const copy = NOT_FOUND_COPY[context];

  return (
    <StatusPageFrame
      context={context}
      tone="neutral"
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      mascotKind="not-found"
      liveRole="status"
      headingRef={headingRef}
      extraLinks={copy.extraLinks}
    >
      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center lg:justify-start">
        <Button asChild className="w-full sm:w-auto">
          <Link href={copy.primary.href}>{copy.primary.label}</Link>
        </Button>
        <Button
          asChild
          className={cn(
            "w-full sm:w-auto",
            copy.secondary.href === "/jeda"
              ? "bg-warm-cta text-warm-cta-foreground hover:bg-warm-cta/90"
              : "border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <Link href={copy.secondary.href}>
            {copy.secondary.href === "/jeda" ? (
              <Clock className="h-4 w-4" aria-hidden="true" />
            ) : null}
            {copy.secondary.label}
          </Link>
        </Button>
      </div>
    </StatusPageFrame>
  );
}

/**
 * Shared full-page error boundary view for `error.tsx` routes.
 * Renders calm Bahasa Indonesia guidance on open canvas (Figma `473:2`) for 5xx render crashes,
 * `NETWORK_UNAVAILABLE`, `INVALID_RESPONSE` / `3xx`, `401`, `403/404`, and `429`.
 */
export function ErrorPageView({
  context = "public",
  error,
  reset,
}: {
  context?: StatusPageContext;
  error?: unknown;
  reset?: () => void;
}) {
  const headingRef = React.useRef<HTMLHeadingElement | null>(null);
  React.useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const homeTarget = homeTargetForContext(context);
  const mapped = error instanceof ApiClientError ? mapApiErrorToUiCopy(error) : null;

  const tone: ErrorUiTone = mapped?.variant ?? "destructive";
  const eyebrow = mapped?.eyebrow ?? "Kendala sementara";
  const title = mapped?.title ?? "Halaman ini belum bisa dibuka";
  const description =
    mapped?.description ??
    (context === "public"
      ? "Terjadi kendala saat menyiapkan tampilan halaman. Coba muat ulang halaman, atau kembali ke beranda."
      : "Terjadi kendala saat menyiapkan tampilan halaman. Coba muat ulang halaman, atau kembali ke beranda ruang kerja Anda.");

  const showRetry = Boolean(reset) && (mapped ? mapped.canRetry : true);
  const showLoginCta = Boolean(mapped?.isAuthExpired);
  const showJeda = context !== "admin";
  const jedaLabel = mapped?.showJedaShortcut ? "Buka Jeda" : "Butuh Jeda";
  const publicQuickLinks: readonly ActionTarget[] | undefined =
    context === "public"
      ? [
          { label: "Kenali Judol", href: "/edukasi" },
          { label: "Bantuan Resmi", href: "/bantuan" },
        ]
      : undefined;

  return (
    <StatusPageFrame
      context={context}
      tone={tone}
      eyebrow={eyebrow}
      title={title}
      description={description}
      requestId={mapped?.requestId}
      mascotKind={tone === "neutral" ? "not-found" : "error"}
      liveRole={tone === "neutral" ? "status" : "alert"}
      headingRef={headingRef}
      extraLinks={publicQuickLinks}
    >
      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center lg:justify-start">
        {showLoginCta ? (
          <Button asChild className="w-full sm:w-auto">
            <Link href="/login?sesi=kedaluwarsa">Masuk kembali</Link>
          </Button>
        ) : null}
        {showRetry ? (
          <Button
            type="button"
            onClick={reset}
            className="w-full sm:w-auto"
          >
            <RotateCcw
              className="h-4 w-4 motion-reduce:animate-none motion-reduce:transition-none"
              aria-hidden="true"
            />
            Coba lagi
          </Button>
        ) : null}
        <Button asChild variant="outline" className="w-full bg-card sm:w-auto">
          <Link href={homeTarget.href}>{homeTarget.label}</Link>
        </Button>
        {showJeda ? (
          <Button
            asChild
            className="w-full bg-warm-cta text-warm-cta-foreground hover:bg-warm-cta/90 sm:w-auto"
          >
            <Link href="/jeda">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {jedaLabel}
            </Link>
          </Button>
        ) : null}
      </div>
    </StatusPageFrame>
  );
}
