interface ArticleBodyProps {
  body: string;
}

/**
 * Renders article prose as plain text with preserved line breaks.
 *
 * ponytail: plain text, no Markdown parser. TDD 5.6 allows "teks atau Markdown
 * aman"; adding a parser is a new dependency and needs Farros to confirm the
 * editorial format. Swap in a sanitized renderer if Markdown is chosen.
 */
export function ArticleBody({ body }: ArticleBodyProps) {
  return (
    <div className="whitespace-pre-line text-base leading-relaxed text-foreground">
      {body}
    </div>
  );
}