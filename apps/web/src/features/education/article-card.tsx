import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PublicArticleSummary } from "@/lib/api/education";
import { formatDateId } from "@/lib/format";

interface ArticleCardProps {
  article: PublicArticleSummary;
}

/** One published F01 article in the public list (PRD FR-01.1). */
export function ArticleCard({ article }: ArticleCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{article.category.name}</Badge>
          <span className="text-xs text-muted-foreground">
            {article.kind === "EXTERNAL" ? "Ringkasan sumber" : "Artikel Pulih"}
          </span>
        </div>
        <CardTitle>
          <Link
            href={`/edukasi/${article.slug}`}
            className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {article.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">{article.summary}</p>
        <p className="text-xs text-muted-foreground">
          Ditinjau {formatDateId(article.reviewedAt)} · {article.editorialCredit}
        </p>
      </CardContent>
    </Card>
  );
}