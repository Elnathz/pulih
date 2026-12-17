import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, use } from "react";
import { ArrowLeft } from "lucide-react";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { ArticleBody } from "@/features/education/article-body";
import { ArticleCover, getArticleCoverSrc } from "@/features/education/article-card";
import { ArticleRecommendationCarousel } from "@/features/education/article-recommendation-carousel";
import { ArticleHelpSources, SourcesList } from "@/features/education/sources-list";
import { formatDateId } from "@/lib/format";
import { getArticle, getArticles, type PublicArticle, type PublicArticleSummary } from "@/lib/api/education";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

// Article content is read per request from the API; blocking prerender is
// expected for a dynamic slug route (Next 16 "blocking-prerender-dynamic").
export const instant = false;

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug).catch(() => null);
  if (!article) {
    return {
      title: "Artikel tidak ditemukan — Pulih",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${article.title} — Pulih`,
    description: article.summary,
  };
}

async function getRecommendedArticles(article: PublicArticle) {
  const recommendations: PublicArticleSummary[] = [];
  const seen = new Set([article.slug]);

  for (const category of [article.category.slug, undefined]) {
    let cursor: string | undefined;
    do {
      const page = await getArticles({ category, cursor, limit: 50 }).catch(() => null);
      if (!page) break;

      for (const candidate of page.articles) {
        if (candidate.kind !== "INTERNAL" || seen.has(candidate.slug)) continue;
        recommendations.push(candidate);
        seen.add(candidate.slug);
        if (recommendations.length === 3) return recommendations;
      }

      if (page.nextCursor === cursor) break;
      cursor = page.nextCursor;
    } while (cursor);
  }
  return recommendations;
}

function ArticleRecommendations({ result }: { result: Promise<PublicArticleSummary[]> }) {
  const recommendations = use(result);
  if (recommendations.length === 0) return null;

  return (
    <section aria-labelledby="bacaan-berikutnya" className="space-y-3 border-t border-border pt-6">
      <ArticleRecommendationCarousel>
        {recommendations.map((item) => (
          <li key={item.slug} className="min-w-0 snap-start">
            <Link
              href={`/edukasi/${item.slug}`}
              aria-labelledby={`rekomendasi-${item.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <ArticleCover
                slug={item.slug}
                sizes="(min-width: 1024px) 288px, (min-width: 640px) 46vw, 82vw"
                className="aspect-video"
              />
              <div className="space-y-2 p-4">
                <h3 id={`rekomendasi-${item.slug}`} className="font-semibold leading-snug underline-offset-4 wrap-anywhere group-hover:underline">
                  {item.title}
                </h3>
                <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground wrap-anywhere">
                  {item.summary}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ArticleRecommendationCarousel>
      <Link href="/edukasi" className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-warm-cta underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        Lihat semua artikel
      </Link>
    </section>
  );
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  const isHelpArticle = article.slug === "mengenali-kanal-bantuan-dan-kapan-menghubungi-profesional";
  const cover = getArticleCoverSrc(article.slug);
  const recommendations = getRecommendedArticles(article);

  return (
    <article className="mx-auto flex max-w-4xl min-w-0 flex-col gap-7 sm:gap-10">
      <header className="mx-auto flex w-full max-w-[68ch] min-w-0 flex-col gap-3 wrap-anywhere">
        <Link
          href="/edukasi"
          className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-warm-cta underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Semua artikel
        </Link>
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl">
          {article.title}
        </h1>
        <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
          {article.summary}
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {article.editorialCredit}
          {` · Ditinjau ${formatDateId(article.reviewedAt)} · ${article.category.name}`}
          {article.kind === "EXTERNAL" ? " · Ringkasan sumber" : ""}
        </p>
      </header>

      {cover ? (
        <figure>
          <SoftEntrance className="relative aspect-video overflow-hidden rounded-lg bg-muted">
            <Image
              src={cover}
              alt=""
              fill
              sizes="(min-width: 960px) 896px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
              className="object-cover"
            />
          </SoftEntrance>
        </figure>
      ) : null}

      <div className="mx-auto flex w-full max-w-[65ch] min-w-0 flex-col gap-7 sm:gap-9">
        <section className="space-y-4" aria-label="Isi artikel">
          {isHelpArticle ? (
            <h2 className="text-xl font-semibold">Kapan mencari bantuan</h2>
          ) : null}
          <div className="text-left lg:text-justify lg:hyphens-auto">
            <ArticleBody body={article.body} />
          </div>
        </section>
        {isHelpArticle ? (
          <ArticleHelpSources sources={article.sources} />
        ) : (
          <SourcesList sources={article.sources} />
        )}
      </div>
      <Suspense fallback={null}>
        <ArticleRecommendations result={recommendations} />
      </Suspense>
    </article>
  );
}
