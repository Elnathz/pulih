import { ArrowUpRight } from "lucide-react";
import type { ArticleSource } from "@/lib/api/education";
import { OFFICIAL_HELP_CHANNELS } from "@/features/public/official-help";

interface SourcesListProps {
  sources: ArticleSource[];
  heading?: { id: string; title: string };
}

/**
 * Curated source credits (PRD FR-01.1). Only reviewed HTTPS URLs are rendered
 * as links; the server already rejects anything else (TDD 5.6).
 */
export function SourcesList({
  sources,
  heading = { id: "sumber-artikel", title: "Sumber dan rujukan" },
}: SourcesListProps) {
  if (sources.length === 0) return null;

  return (
    <section
      aria-labelledby={heading.id}
      className="flex min-w-0 flex-col gap-3"
    >
      <h2 id={heading.id} className="text-xl font-semibold">
        {heading.title}
      </h2>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card text-sm leading-relaxed">
        {sources.map((source) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-start justify-between gap-3 rounded-md px-4 py-3 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="min-w-0">
                <span className="block wrap-break-word font-medium underline underline-offset-4">{source.title}</span>{" "}
                <span className="block wrap-anywhere text-muted-foreground">{source.publisher}</span>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" className="mt-1 shrink-0 text-warm-cta" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ArticleHelpSources({ sources }: { sources: ArticleSource[] }) {
  const helpSources: ArticleSource[] = [];
  const reportSources: ArticleSource[] = [];
  const otherSources: ArticleSource[] = [];

  for (const source of sources) {
    const channel = OFFICIAL_HELP_CHANNELS.find(
      (item) => item.url.replace(/\/$/, "") === source.url.replace(/\/$/, ""),
    );
    if (channel?.category === "Dukungan psikologis") {
      helpSources.push(source);
    } else if (channel?.category === "Pelaporan konten" || channel?.category === "Keamanan rekening") {
      reportSources.push(source);
    } else {
      otherSources.push(source);
    }
  }

  return (
    <>
      <SourcesList sources={helpSources} heading={{ id: "kanal-bantuan", title: "Kanal bantuan" }} />
      <SourcesList sources={reportSources} heading={{ id: "kanal-pelaporan", title: "Kanal pelaporan" }} />
      <SourcesList sources={otherSources} />
    </>
  );
}
