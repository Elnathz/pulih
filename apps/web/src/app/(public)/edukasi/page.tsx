import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { UnavailableState } from "@/components/shared/unavailable-state";
import { Button } from "@/components/ui/button";
import { ArticleCard } from "@/features/education/article-card";
import { ArticleSearch } from "@/features/education/article-search";
import { CalculatorPanel } from "@/features/education/calculator-panel";
import { getArticleCategories, getArticles } from "@/lib/api/education";

export const metadata: Metadata = {
  title: "Kenali Judol — Pulih",
  description:
    "Artikel edukasi terkurasi tentang judi online dan kalkulator estimasi pengeluaran.",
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
      <div className="flex flex-col gap-6">
        <PageHeading />
        <ErrorState
          title="Artikel belum bisa dimuat"
          description="Layanan edukasi sedang tidak tersedia. Kalkulator di bawah tetap bisa dipakai."
        />
        <CalculatorPanel />
      </div>
    );
  }

  const filtered = Boolean(category || activeSearch);
  const nextHref = page.nextCursor
    ? buildHref({ category, search: activeSearch, cursor: page.nextCursor })
    : null;

  return (
    <div className="flex flex-col gap-8">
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
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {page.articles.map((article) => (
              <li key={article.slug}>
                <ArticleCard article={article} />
              </li>
            ))}
          </ul>

          {nextHref ? (
            <div className="flex justify-center">
              <Button asChild variant="outline">
                <Link href={nextHref}>Muat artikel berikutnya</Link>
              </Button>
            </div>
          ) : null}
        </>
      )}

      <CalculatorPanel />
    </div>
  );
}

function PageHeading() {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Kenali Judol
      </h1>
      <p className="max-w-2xl text-sm text-muted-foreground">
        Artikel terkurasi tentang judi online, dampaknya, dan cara memulihkan
        keuangan. Semua bisa dibaca tanpa akun.
      </p>
    </div>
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