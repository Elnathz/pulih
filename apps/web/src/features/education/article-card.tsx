import Link from "next/link";
import type { PublicArticleSummary } from "@/lib/api/education";
import { cn } from "@/lib/utils";

interface ArticleCardProps {
  article: PublicArticleSummary;
  /** Wide lead card with the cover in a side column (Figma 362:1322). */
  featured?: boolean;
}

/**
 * Rough read time for the summary we actually have (the list DTO has no body).
 * Derived, never invented: 200 words/minute, minimum one minute, prefixed with
 * "±" so it reads as an estimate rather than a promise.
 */
function estimateReadingMinutes(article: PublicArticleSummary): number {
  const words = `${article.title} ${article.summary}`
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/**
 * Token-based cover standing in for the Figma article photos, which have no
 * confirmed license (AGENTS 8.3). Concentric rings read as "napas" so the
 * stand-in still belongs to the brand; no copy is baked in, so swapping to a
 * real image later is a one-line change. Recorded in docs/design/ASSETS.md.
 */
function ArticleCover({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden bg-gradient-to-br from-secondary via-secondary to-accent",
        className,
      )}
    >
      <span className="absolute -bottom-16 -left-12 size-44 rounded-full bg-primary/10" />
      <span className="absolute -right-12 -top-12 size-44 rounded-full border border-primary/25" />
      <span className="absolute right-6 top-7 size-16 rounded-full border border-warm-cta/30" />
      <span className="absolute bottom-6 left-6 h-px w-10 bg-warm-cta/70" />
    </div>
  );
}

const CARD_LINK_CLASS =
  "inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const CATEGORY_EYEBROW_CLASS =
  "text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-warm-cta";

const READING_TIME_CLASS = "text-xs text-muted-foreground";

function CardLink({ slug, label }: { slug: string; label: string }) {
  return (
    <Link href={`/edukasi/${slug}`} className={CARD_LINK_CLASS}>
      {label}
      <span aria-hidden="true" className="ml-1.5">
        →
      </span>
    </Link>
  );
}

export function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const readingTime = `±${estimateReadingMinutes(article)} menit baca`;

  if (featured) {
    return (
      <article className="grid overflow-hidden rounded-xl border border-border bg-card md:grid-cols-12">
        <div className="flex flex-col gap-4 p-6 sm:p-8 md:col-span-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={CATEGORY_EYEBROW_CLASS}>
              {article.category.name}
            </span>
            <span aria-hidden="true" className="text-xs text-muted-foreground">
              ·
            </span>
            <span className={READING_TIME_CLASS}>{readingTime}</span>
          </div>
          <h2 className="text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
            <Link
              href={`/edukasi/${article.slug}`}
              className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {article.title}
            </Link>
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {article.summary}
          </p>
          <CardLink slug={article.slug} label="Baca selengkapnya" />
        </div>
        <ArticleCover className="min-h-48 border-t border-border md:col-span-5 md:min-h-full md:border-l md:border-t-0" />
      </article>
    );
  }

  return (
    <article className="flex h-full flex-col rounded-xl border border-border bg-card p-5 sm:p-6">
      <ArticleCover className="aspect-[16/10] rounded-md" />
      <div className="mt-5 flex flex-1 flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className={CATEGORY_EYEBROW_CLASS}>
            {article.category.name}
          </span>
          <span className={READING_TIME_CLASS}>{readingTime}</span>
        </div>
        <h3 className="text-lg font-bold leading-snug tracking-tight text-foreground">
          <Link
            href={`/edukasi/${article.slug}`}
            className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {article.title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {article.summary}
        </p>
        <div className="mt-auto pt-1">
          <CardLink slug={article.slug} label="Baca selengkapnya" />
        </div>
      </div>
    </article>
  );
}