interface ArticleBodyProps {
  body: string;
}

/**
 * Renders article prose as plain text with preserved line breaks.
 *
 * Format note: plain text (`whitespace-pre-line`), no Markdown parser.
 * Farros confirmed plain text for MVP to avoid extra parser dependencies
 * and XSS surface (PR #14 review).
 */
export function ArticleBody({ body }: ArticleBodyProps) {
  return (
    <div className="max-w-prose whitespace-pre-line text-base leading-relaxed text-foreground">
      {body}
    </div>
  );
}