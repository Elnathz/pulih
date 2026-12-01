import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LegalDocumentContent } from "./legal-documents";

interface LegalDocumentViewProps {
  document: LegalDocumentContent;
}

/**
 * Renders versioned public legal documents (Terms / Privacy) with neutral
 * WBS 1.6 tokens and comfortable prose reading width.
 */
export function LegalDocumentView({ document }: LegalDocumentViewProps) {
  return (
    <article className="mx-auto flex max-w-prose flex-col gap-6">
      <header className="flex flex-col gap-3 border-b border-border pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Versi {document.version}</Badge>
          <span className="text-xs text-muted-foreground">
            {document.statusNote}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {document.title}
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          {document.intro}
        </p>
      </header>

      <div className="flex flex-col gap-6">
        {document.sections.map((section) => (
          <section
            key={section.id}
            aria-labelledby={section.id}
            className="flex flex-col gap-3"
          >
            <h2
              id={section.id}
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              {section.heading}
            </h2>

            {section.paragraphs?.map((paragraph) => (
              <p
                key={paragraph}
                className="text-sm leading-relaxed text-foreground sm:text-base"
              >
                {paragraph}
              </p>
            ))}

            {section.bullets ? (
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-foreground sm:text-base">
                {section.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}

            {section.orderedItems ? (
              <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-foreground sm:text-base">
                {section.orderedItems.map((group) => (
                  <li key={group.title} className="space-y-1.5">
                    <p className="font-medium text-foreground">{group.title}</p>
                    <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
                      {group.details.map((detail) => (
                        <li key={detail}>{detail}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            ) : null}

            {section.note ? (
              <p className="rounded-md border border-border bg-muted/40 p-3 text-sm leading-relaxed text-muted-foreground">
                {section.note}
              </p>
            ) : null}
          </section>
        ))}
      </div>

      <footer className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
        <Button asChild variant="outline">
          <Link href={document.siblingHref}>{document.siblingLabel}</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">Kembali ke beranda</Link>
        </Button>
      </footer>
    </article>
  );
}
