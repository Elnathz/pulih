import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArticleBody } from "@/features/education/article-body";
import { SourcesList } from "@/features/education/sources-list";
import { formatDateId } from "@/lib/format";
import { getArticle } from "@/lib/api/education";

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

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();

  return (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/edukasi"
          className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          ← Semua artikel
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{article.category.name}</Badge>
          <span className="text-xs text-muted-foreground">
            {article.kind === "EXTERNAL" ? "Ringkasan sumber" : "Artikel Pulih"}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {article.title}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          {article.summary}
        </p>
        <p className="text-xs text-muted-foreground">
          Ditinjau {formatDateId(article.reviewedAt)} · {article.editorialCredit}
        </p>
      </div>

      <ArticleBody body={article.body} />

      <SourcesList sources={article.sources} />

      <div className="border-t border-border pt-6">
        <Button asChild variant="outline">
          <Link href="/edukasi">Kembali ke daftar artikel</Link>
        </Button>
      </div>
    </article>
  );
}