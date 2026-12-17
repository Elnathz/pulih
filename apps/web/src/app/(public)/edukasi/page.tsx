import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Reveal } from "@/components/shared/reveal";
import { SectionLabel } from "@/components/shared/section-label";
import { UnavailableState } from "@/components/shared/unavailable-state";
import { Button } from "@/components/ui/button";
import { ArticleCard } from "@/features/education/article-card";
import { ArticleSearch } from "@/features/education/article-search";
import { getArticleCategories, getArticles } from "@/lib/api/education";

export const metadata: Metadata = {
  title: "Artikel & Edukasi · Pulih",
  description:
    "Panduan praktis tentang judi online, pemulihan, dan keuangan yang dapat diakses tanpa akun.",
};

interface EdukasiPageProps {
  searchParams: Promise<{ category?: string; search?: string; cursor?: string }>;
}

// The list is driven by searchParams, so it cannot be prerendered (Next 16
// "blocking-prerender-dynamic"). The API fetch itself is revalidated at 60s.
export const instant = false;

export default async function EdukasiPage({ searchParams }: EdukasiPageProps) {
  const { category, search, cursor } = await searchParams;
  const activeSearch = search?.trim() || undefined;

  let categories;
  let page;
  try {
    [categories, page] = await Promise.all([
      getArticleCategories(),
      getArticles({ category, search: activeSearch, cursor }),
    ]);
  } catch {
    return (
      <div className="flex flex-col gap-10 sm:gap-12">
        <PageHeading />
        <ErrorState
          title="Artikel belum bisa dimuat"
          description="Layanan edukasi sedang tidak tersedia. Kamu tetap bisa mencoba refleksi anonim di bawah."
        />
        <AnonymousScreeningBanner />
      </div>
    );
  }

  const filtered = Boolean(category || activeSearch);
  const nextHref = page.nextCursor
    ? buildHref({ category, search: activeSearch, cursor: page.nextCursor })
    : null;
  const [featuredArticle, ...restArticles] = page.articles;

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <PageHeading />

      <Reveal>
        <ArticleSearch
          categories={categories}
          activeCategory={category}
          activeSearch={activeSearch}
        />
      </Reveal>

      {page.articles.length === 0 ? (
        filtered ? (
          <EmptyState
            title="Tidak ada artikel yang cocok"
            description="Coba kata kunci lain atau pilih semua kategori."
            action={
              <Button asChild variant="outline">
                <Link href="/edukasi">Reset pencarian</Link>
              </Button>
            }
          />
        ) : (
          <UnavailableState
            title="Belum ada artikel terbit"
            description="Artikel edukasi sedang disiapkan tim editorial. Kamu tetap bisa mencoba refleksi anonim di bawah."
            badgeLabel="Menunggu publikasi"
          />
        )
      ) : (
        <>
          <Reveal>
            <ArticleCard article={featuredArticle} featured />
          </Reveal>

          {restArticles.length > 0 ? (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {restArticles.map((article, index) => (
                <Reveal key={article.slug} as="li" delayMs={(index % 3) * 70}>
                  <ArticleCard article={article} />
                </Reveal>
              ))}
            </ul>
          ) : null}

          {nextHref ? (
            <div className="flex justify-center">
              <Button asChild variant="outline">
                <Link href={nextHref}>Muat artikel berikutnya</Link>
              </Button>
            </div>
          ) : null}
        </>
      )}

      <Reveal>
        <AnonymousScreeningBanner />
      </Reveal>
    </div>
  );
}

function PageHeading() {
  return (
    <section className="hero-stagger-1 flex flex-col gap-5 border-b border-border pb-10">
      <SectionLabel>Pustaka edukasi</SectionLabel>
      <h1 className="font-display text-[2rem] font-bold leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[3.25rem] sm:leading-[1.05] lg:text-[3.5rem]">
        Bacaan tenang untuk memahami kebiasaan dan pemulihan
      </h1>
      <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
        Panduan praktis untuk memahami dorongan, menata ulang keuangan, dan
        membangun ritme harian tanpa menghakimi. Semua bisa dibaca tanpa akun.
      </p>
    </section>
  );
}

function AnonymousScreeningBanner() {
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-border/80 bg-card p-6 shadow-[var(--card-shadow)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex max-w-xl flex-col gap-1.5">
        <p className="text-lg font-semibold text-foreground">
          Ingin refleksi kondisi diri tanpa perlu masuk akun?
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Jawab beberapa pertanyaan singkat langsung di perangkatmu. Seluruh
          jawaban tamu hanya berjalan di memori browser dan tidak dikirim ke
          server.
        </p>
      </div>
      <Button asChild className="min-h-11 w-full shrink-0 px-5 sm:w-auto">
        <Link href="/skrining">Mulai skrining anonim</Link>
      </Button>
    </section>
  );
}

function buildHref(params: {
  category?: string;
  search?: string;
  cursor: string;
}): string {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  query.set("cursor", params.cursor);
  return `/edukasi?${query}`;
}
