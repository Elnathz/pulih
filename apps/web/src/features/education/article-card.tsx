import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PublicArticleSummary } from "@/lib/api/education";
import { cn } from "@/lib/utils";

interface ArticleCardProps {
  article: PublicArticleSummary;
  /** Wide lead card with the cover in a side column (Figma 362:1322). */
  featured?: boolean;
}

/**
 * The list DTO has no body, so we cannot derive a real read time from it.
 * Show an honest kind marker instead of a fake "±1 menit baca". A derived
 * estimate can return once the list DTO exposes an actual word or body count.
 */
function readingLabel(article: PublicArticleSummary): string {
  return article.kind === "EXTERNAL" ? "Ringkasan sumber" : "Artikel Pulih";
}

/**
 * Covers generated for the seven seeded editorial articles (Issue #70). The
 * mapping is purely `article.slug` 1-to-1 so a newly published article never
 * inherits a themed image that does not match its content; anything outside
 * this list keeps the token cover below. Recorded in docs/design/ASSETS.md.
 */
const ARTICLE_COVERS: Record<string, string> = {
  "memahami-pola-candu-judi-online":
    "/illustrations/edukasi-cara-kerja-judi-online.webp",
  "langkah-praktis-saat-dorongan-muncul":
    "/illustrations/edukasi-memberi-jeda-saat-dorongan.webp",
  "kanal-bantuan-resmi-dan-pelaporan-judi-online":
    "/illustrations/edukasi-kanal-bantuan-pelaporan-resmi.webp",
  "mengenali-pemicu-rawan-dan-pengalihan":
    "/illustrations/edukasi-mengenali-pemicu-pengalihan.webp",
  "menghadapi-kekambuhan-tanpa-rasa-bersalah":
    "/illustrations/edukasi-menghadapi-kekambuhan.webp",
  "menata-ulang-cicilan-tanpa-menambah-utang":
    "/illustrations/edukasi-menata-ulang-cicilan.webp",
  "mengenali-kanal-bantuan-dan-kapan-menghubungi-profesional":
    "/illustrations/edukasi-kanal-bantuan-profesional.webp",
};

/**
 * Token-based cover standing in for the Figma article photos, which have no
 * confirmed license (AGENTS 8.3). Concentric rings read as "napas" so the
 * stand-in still belongs to the brand; no copy is baked in. Articles without a
 * generated cover keep this version. Recorded in docs/design/ASSETS.md.
 *
 * The generated covers are decorative next to the card title, so they carry an
 * empty alt instead of repeating the heading for screen readers.
 */
function ArticleCover({
  slug,
  sizes,
  className,
}: {
  slug: string;
  sizes: string;
  className?: string;
}) {
  const src = ARTICLE_COVERS[slug];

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
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 ease-[var(--ease-pulih)] group-hover:scale-[1.03]"
        />
      ) : null}
    </div>
  );
}

const CARD_LINK_CLASS =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-foreground underline decoration-primary/30 decoration-1 underline-offset-4 transition-[color,text-decoration-color] duration-150 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const CATEGORY_EYEBROW_CLASS = "text-xs font-semibold text-warm-cta";

const KIND_LABEL_CLASS = "text-xs text-muted-foreground";

function CardLink({ slug, label }: { slug: string; label: string }) {
  return (
    <Link href={`/edukasi/${slug}`} className={CARD_LINK_CLASS}>
      <span>{label}</span>
      <ArrowRight
        aria-hidden="true"
        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
      />
    </Link>
  );
}

export function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const kindLabel = readingLabel(article);

  if (featured) {
    return (
      <article className="group grid overflow-hidden rounded-lg border border-border bg-card transition-[border-color] duration-200 hover:border-primary/35 md:grid-cols-12">
        <div className="flex flex-col gap-4 p-6 sm:p-8 md:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className={CATEGORY_EYEBROW_CLASS}>
              {article.category.name}
            </span>
            <span className={KIND_LABEL_CLASS}>{kindLabel}</span>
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
        <ArticleCover
          slug={article.slug}
          sizes="(min-width: 768px) 42vw, 100vw"
          className="min-h-48 border-t border-border md:col-span-5 md:min-h-full md:border-l md:border-t-0"
        />
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col rounded-lg border border-border bg-card p-5 transition-[border-color] duration-200 hover:border-primary/35 sm:p-6">
      <ArticleCover
        slug={article.slug}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        className="aspect-[16/10] rounded-md"
      />
      <div className="mt-5 flex flex-1 flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className={CATEGORY_EYEBROW_CLASS}>
            {article.category.name}
          </span>
          <span className={KIND_LABEL_CLASS}>{kindLabel}</span>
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