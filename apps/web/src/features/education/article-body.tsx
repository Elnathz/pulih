import { ChevronDown } from "lucide-react";
import { SoftDisclosure } from "@/components/shared/soft-entrance";

interface ArticleBodyProps {
  body: string;
}

const paragraphBreak = /\n(?:[ \t]*\n)+/g;
const longArticleWords = 600;
const previewWords = 220;

function continuationStart(text: string): number {
  const words = [...text.matchAll(/\S+/g)];
  if (words.length <= longArticleWords) return text.length;

  const end = words[previewWords].index;
  const preview = text.slice(0, end);
  const lastParagraph = [...preview.matchAll(paragraphBreak)].at(-1);
  if (lastParagraph) return lastParagraph.index;

  const sentences = new Intl.Segmenter("id", { granularity: "sentence" }).segment(preview);
  return [...sentences].at(-1)?.index || end;
}

/** Blank lines separate paragraphs. React renders the editorial body as text. */
function ArticleParagraphs({ body }: ArticleBodyProps) {
  return (
    <div className="flex flex-col gap-5">
      {body.trim().split(paragraphBreak).filter(Boolean).map((paragraph, index) => (
        <p
          key={index}
          className="whitespace-pre-line wrap-break-word text-base leading-[1.8] text-foreground sm:text-lg"
        >
          {paragraph}
        </p>
      ))}
    </div>
  );
}

export function ArticleBody({ body }: ArticleBodyProps) {
  const text = body.trim().replace(/\r\n?/g, "\n");
  const split = continuationStart(text);
  if (split === text.length) return <ArticleParagraphs body={text} />;

  return (
    <div className="flex flex-col gap-5">
      <ArticleParagraphs body={text.slice(0, split)} />
      <SoftDisclosure
        className="group"
        contentClassName="pt-5"
        summary={(
          <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-sm text-left font-semibold text-warm-cta underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Baca artikel lengkap</span>
            <span className="hidden group-open:inline">Tutup lanjutan artikel</span>
            <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180 motion-safe:transition-transform" />
          </summary>
        )}
      >
        <ArticleParagraphs body={text.slice(split)} />
      </SoftDisclosure>
    </div>
  );
}
