import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ParallaxImageFrame } from "@/components/shared/scroll-scrub";
import type { PublicArticleSummary } from "@/lib/api/education";
import { cn } from "@/lib/utils";

interface ArticleCardProps {
  article: PublicArticleSummary;
  /** Wide lead card with the cover in a side column (Figma 362:1322). */
  featured?: boolean;
}

// List DTO omits body text, so show article kind instead of an invented read time.
function readingLabel(article: PublicArticleSummary): string {
  return article.kind === "EXTERNAL" ? "Ringkasan sumber" : "Artikel Pulih";
}

// Mapped 1:1 by slug so newly published articles fall back to the neutral token cover.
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

export function getArticleCoverSrc(slug: string): string | undefined {
  return Object.hasOwn(ARTICLE_COVERS, slug) ? ARTICLE_COVERS[slug] : undefined;
}

/**
 * Token-based cover standing in for the Figma article photos, which have no
 * confirmed license (AGENTS 8.3). Concentric rings read as "napas" so the
 * stand-in still belongs to the brand; no copy is baked in. Articles without a
 * generated cover keep this version. Recorded in docs/design/ASSETS.md.
 *
 * The generated covers are decorative next to the card title, so they carry an
 * empty alt instead of repeating the heading for screen readers.
 */
export function ArticleCover({
  slug,
  sizes,
  className,
}: {
  slug: string;
  sizes: string;
  className?: string;
}) {
  const src = getArticleCoverSrc(slug);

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
        <ParallaxImageFrame travel={18} className="h-full w-full">
          <Image
            src={src}
            alt=""
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 ease-[var(--ease-pulih)] group-hover:scale-[1.04]"
          />
        </ParallaxImageFrame>
      ) : null}
    </div>
  );
}

const CARD_LINK_CLASS =
  "inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-primary/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const CATEGORY_EYEBROW_CLASS = "text-xs font-semibold text-warm-cta";

const KIND_LABEL_CLASS = "text-xs text-muted-foreground";

function CardLink({ slug, label }: { slug: string; label: string }) {
  return (
    <Link href={`/edukasi/${slug}`} className={CARD_LINK_CLASS}>
      <span>{label}</span>
      <ChevronRight
        aria-hidden="true"
        className="ml-1 size-4 transition-transform duration-150 group-hover:translate-x-0.5"
      />
    </Link>
  );
}

export function ArticleCard({ article, featured = false }: ArticleCardProps) {
  const kindLabel = readingLabel(article);

  if (featured) {
    return (
      <article className="group grid overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[var(--card-shadow)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--card-shadow-hover)] md:grid-cols-12">
        <ArticleCover
          slug={article.slug}
          sizes="(min-width: 768px) 42vw, 100vw"
          className="aspect-[16/9] border-b border-border md:order-2 md:col-span-5 md:aspect-auto md:min-h-full md:border-b-0 md:border-l"
        />
        <div className="flex flex-col gap-3 p-4 sm:gap-4 sm:p-8 md:order-1 md:col-span-7">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className={CATEGORY_EYEBROW_CLASS}>
              {article.category.name}
            </span>
            <span aria-hidden="true" className="text-xs text-muted-foreground">
              ·
            </span>
            <span className={KIND_LABEL_CLASS}>{kindLabel}</span>
          </div>
          <h2 className="text-lg font-bold leading-snug tracking-tight text-foreground sm:text-3xl sm:leading-tight">
            <Link
              href={`/edukasi/${article.slug}`}
              className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {article.title}
            </Link>
          </h2>
          <p className="line-clamp-2 max-w-xl text-xs leading-relaxed text-muted-foreground sm:line-clamp-none sm:text-base">
            {article.summary}
          </p>
          <CardLink slug={article.slug} label="Baca selengkapnya" />
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-row items-center gap-3.5 rounded-2xl border border-border/80 bg-card p-3.5 shadow-[var(--card-shadow)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[var(--card-shadow-hover)] sm:flex-col sm:items-stretch sm:gap-0 sm:p-6">
      <ArticleCover
        slug={article.slug}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 96px"
        className="size-24 shrink-0 rounded-xl sm:aspect-[16/10] sm:h-auto sm:w-full"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:mt-5 sm:gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <span className={CATEGORY_EYEBROW_CLASS}>
            {article.category.name}
          </span>
          <span className={KIND_LABEL_CLASS}>{kindLabel}</span>
        </div>
        <h3 className="line-clamp-2 text-sm font-bold leading-snug tracking-tight text-foreground sm:line-clamp-none sm:text-lg">
          <Link
            href={`/edukasi/${article.slug}`}
            className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {article.title}
          </Link>
        </h3>
        <p className="hidden line-clamp-3 text-sm leading-relaxed text-muted-foreground sm:block">
          {article.summary}
        </p>
        <div className="pt-0.5 sm:mt-auto sm:pt-1">
          <CardLink slug={article.slug} label="Baca selengkapnya" />
        </div>
      </div>
    </article>
  );
}
