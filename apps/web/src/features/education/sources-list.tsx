import type { ArticleSource } from "@/lib/api/education";

interface SourcesListProps {
  sources: ArticleSource[];
}

/**
 * Curated source credits (PRD FR-01.1). Only reviewed HTTPS URLs are rendered
 * as links; the server already rejects anything else (TDD 5.6).
 */
export function SourcesList({ sources }: SourcesListProps) {
  if (sources.length === 0) return null;

  return (
    <section aria-labelledby="sumber-artikel" className="flex flex-col gap-2">
      <h2 id="sumber-artikel" className="text-base font-semibold">
        Sumber
      </h2>
      <ul className="flex flex-col gap-2 text-sm">
        {sources.map((source) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {source.title}
            </a>
            <span className="text-muted-foreground"> — {source.publisher}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}