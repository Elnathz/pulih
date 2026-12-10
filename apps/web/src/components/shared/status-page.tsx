"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Clock, Compass, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApiClientError } from "@/lib/api/client";
import { mapApiErrorToUiCopy, type ErrorUiTone } from "@/lib/api/error-copy";
import { cn } from "@/lib/utils";

export type StatusPageContext =
  | "public"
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
  if (context === "user") return { label: "Kembali ke Dashboard", href: "/dashboard" };
  if (context === "admin") return { label: "Kembali ke Panel Admin", href: "/admin" };
  if (context === "partner") return { label: "Kembali ke Workspace Mitra", href: "/partner" };
  if (context === "professional") {
    return { label: "Kembali ke Workspace Profesional", href: "/professional" };
  }
  return { label: "Kembali ke Beranda", href: "/" };
}

/**
 * Minimal vector mascot in Pulih palette tokens with `?` (404) or `!` (error)
 * speech badge, intentionally free of raw HTTP status numbers.
 */
function StatusMascot({ kind }: { kind: "not-found" | "error" }) {
  const symbol = kind === "not-found" ? "?" : "!";
  return (
    <svg
      viewBox="0 0 120 96"
      className="h-24 w-28 shrink-0"
      role="img"
      aria-hidden="true"
    >
      <circle cx="54" cy="52" r="34" fill="var(--secondary)" />
      <rect
        x="30"
        y="30"
        width="48"
        height="46"
        rx="16"
        fill="var(--primary)"
      />
      <circle cx="46" cy="50" r="3.2" fill="var(--primary-foreground)" />
      <circle cx="62" cy="50" r="3.2" fill="var(--primary-foreground)" />
      <path
        d="M46 61 Q54 57 62 61"
        fill="none"
        stroke="var(--primary-foreground)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle
        cx="90"
        cy="26"
        r="16"
        fill="var(--card)"
        stroke={kind === "not-found" ? "var(--warm-cta)" : "var(--destructive)"}
        strokeWidth="2.5"
      />
      <text
        x="90"
        y="32"
        textAnchor="middle"
        fontSize="18"
        fontWeight="700"
        fill={kind === "not-found" ? "var(--warm-cta)" : "var(--destructive)"}
      >
        {symbol}
      </text>
    </svg>
  );
}

function StatusCardFrame({
  tone,
  eyebrow,
  title,
  description,
  requestId,
  mascotKind,
  liveRole,
  headingRef,
  children,
}: {
  tone: ErrorUiTone;
  eyebrow: string;
  title: string;
  description: string;
  requestId?: string;
  mascotKind: "not-found" | "error";
  liveRole: "status" | "alert";
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  children: React.ReactNode;
}) {
  const Icon =
    mascotKind === "not-found"
      ? Compass
      : tone === "warm"
        ? Clock
        : AlertCircle;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col justify-center px-4 py-8 sm:px-6 md:max-w-2xl md:py-12">
      <section
        role={liveRole}
        aria-live={liveRole === "alert" ? "assertive" : "polite"}
        className={cn(
          "flex flex-col gap-6 rounded-xl border border-border border-l-4 bg-card p-6 sm:p-8",
          tone === "neutral" && "border-l-primary",
          tone === "warm" && "border-l-warm-cta bg-muted",
          tone === "destructive" && "border-l-destructive",
        )}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={tone === "neutral" ? "secondary" : "outline"}
                className={cn(
                  "gap-1.5",
                  tone === "warm" && "border-warm-cta/40 text-warm-cta",
                  tone === "destructive" &&
                    "border-destructive/40 text-destructive",
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{eyebrow}</span>
              </Badge>
            </div>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl font-semibold tracking-tight text-foreground focus:outline-none sm:text-3xl"
            >
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
            {requestId ? (
              <p className="text-xs text-muted-foreground">
                Kode rujukan: {requestId}
              </p>
            ) : null}
          </div>
          <div className="self-start sm:self-center">
            <StatusMascot kind={mascotKind} />
          </div>
        </div>
        {children}
      </section>
    </div>
  );
}

/**
 * Shared 404 view aligned with `docs/design/error-and-not-found-states.md`
 * (focuses `<h1>` on mount, keeps `Butuh Jeda` reachable, zero HTTP numbers).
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
    <StatusCardFrame
      tone="neutral"
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      mascotKind="not-found"
      liveRole="status"
      headingRef={headingRef}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <Button asChild className="w-full sm:w-auto">
            <Link href={copy.primary.href}>{copy.primary.label}</Link>
          </Button>
          <Button
            asChild
            className={cn(
              "w-full sm:w-auto",
              copy.secondary.href === "/jeda"
                ? "bg-warm-cta text-warm-cta-foreground hover:bg-warm-cta/90"
                : "border border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Link href={copy.secondary.href}>{copy.secondary.label}</Link>
          </Button>
        </div>
        {copy.extraLinks && copy.extraLinks.length > 0 ? (
          <nav
            aria-label="Tautan bantuan cepat"
            className="flex flex-wrap items-center gap-4 pt-1 text-sm"
          >
            {copy.extraLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </div>
    </StatusCardFrame>
  );
}

/**
 * Shared full-page error boundary view for `error.tsx` routes.
 * Renders calm Bahasa Indonesia guidance for 5xx render crashes,
 * `NETWORK_UNAVAILABLE`, `INVALID_RESPONSE` / `3xx`, and `429`.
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

  return (
    <StatusCardFrame
      tone={tone}
      eyebrow={eyebrow}
      title={title}
      description={description}
      requestId={mapped?.requestId}
      mascotKind={tone === "neutral" ? "not-found" : "error"}
      liveRole={tone === "neutral" ? "status" : "alert"}
      headingRef={headingRef}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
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
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href={homeTarget.href}>{homeTarget.label}</Link>
          </Button>
          {showJeda ? (
            <Button
              asChild
              className="w-full bg-warm-cta text-warm-cta-foreground hover:bg-warm-cta/90 sm:w-auto"
            >
              <Link href="/jeda">{jedaLabel}</Link>
            </Button>
          ) : null}
        </div>
        {context === "public" ? (
          <nav
            aria-label="Tautan bantuan cepat"
            className="flex flex-wrap items-center gap-4 pt-1 text-sm"
          >
            <Link
              href="/edukasi"
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Kenali Judol
            </Link>
            <Link
              href="/bantuan"
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Bantuan Resmi
            </Link>
          </nav>
        ) : null}
      </div>
    </StatusCardFrame>
  );
}
