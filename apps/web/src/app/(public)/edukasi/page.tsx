import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { UnavailableState } from "@/components/shared/unavailable-state";
import { Button } from "@/components/ui/button";
import { ArticleCard } from "@/features/education/article-card";
import { ArticleSearch } from "@/features/education/article-search";
import { CalculatorPanel } from "@/features/education/calculator-panel";
import { getArticleCategories, getArticles } from "@/lib/api/education";

export const metadata: Metadata = {
  title: "Artikel & Edukasi — Pulih",
  description:
    "Panduan praktis tentang judi online, pemulihan, dan keuangan, plus kalkulator estimasi pengeluaran yang berjalan lokal.",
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
      <div className="flex flex-col gap-12">
        <PageHeading />
        <ErrorState
          title="Artikel belum bisa dimuat"
          description="Layanan edukasi sedang tidak tersedia. Kalkulator di bawah tetap bisa dipakai."
        />
        <CalculatorPanel />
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
    <div className="flex flex-col gap-12">
      <PageHeading />

      <ArticleSearch
        categories={categories}
        activeCategory={category}
        activeSearch={activeSearch}
      />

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
            description="Artikel edukasi sedang disiapkan tim editorial. Kalkulator di bawah sudah bisa dipakai."
            badgeLabel="Menunggu publikasi"
            wbsRef="WBS 2.1 · F01"
          />
        )
      ) : (
        <>
          <ArticleCard article={featuredArticle} featured />

          {restArticles.length > 0 ? (
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {restArticles.map((article) => (
                <li key={article.slug}>
                  <ArticleCard article={article} />
                </li>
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

      <div id="kalkulator">
        <CalculatorPanel />
      </div>

      <AnonymousScreeningBanner />
    </div>
  );
}

function PageHeading() {
  return (
    <section className="flex flex-col gap-5 border-b border-border pb-10">
      <p className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
        <BookOpen className="size-3.5 text-primary" aria-hidden="true" />
        Pustaka Edukasi
      </p>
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
    <section className="flex flex-col gap-6 rounded-lg border border-border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div className="flex max-w-xl flex-col gap-1.5">
        <p className="text-lg font-semibold text-foreground">
          Ingin melihat gambaran lebih jelas tanpa perlu masuk akun?
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Gunakan alat bantu privat kami langsung di perangkatmu. Seluruh
          perhitungan dan jawaban refleksi tidak dikirim ke server.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="min-h-11 px-5">
          <Link href="#kalkulator">Coba kalkulator dana</Link>
        </Button>
        <Button asChild className="min-h-11 px-5">
          <Link href="/skrining">Mulai skrining anonim</Link>
        </Button>
      </div>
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
