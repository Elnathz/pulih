import Link from "next/link";
import { Input } from "@/components/ui/input";
import type { ArticleCategory } from "@/lib/api/education";
import { cn } from "@/lib/utils";

interface ArticleSearchProps {
  categories: ArticleCategory[];
  activeCategory?: string;
  activeSearch?: string;
}

function categoryHref(slug: string | null, search?: string): string {
  const query = new URLSearchParams();
  if (slug) query.set("category", slug);
  if (search) query.set("search", search);
  const suffix = query.toString();
  return suffix ? `/edukasi?${suffix}` : "/edukasi";
}

/**
 * Plain GET form plus link-based category chips: works without JavaScript and
 * keeps the query in the URL so a filtered list is shareable (native platform
 * over JS). Enter submits the form; the pill field and chips sit on one row on
 * desktop so the filter block stays quiet (Figma 362:1322).
 */
export function ArticleSearch({
  categories,
  activeCategory,
  activeSearch,
}: ArticleSearchProps) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <form
        method="get"
        action="/edukasi"
        role="search"
        className="w-full lg:max-w-xs"
      >
        <label htmlFor="edukasi-cari" className="sr-only">
          Cari judul atau kata kunci
        </label>
        <div className="relative">
          <button
            type="submit"
            aria-label="Cari artikel"
            className="absolute left-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="size-4">
              <circle cx="8.5" cy="8.5" r="5.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="m12.5 12.5 3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <Input
            id="edukasi-cari"
            name="search"
            type="search"
            defaultValue={activeSearch ?? ""}
            maxLength={80}
            enterKeyHint="search"
            placeholder="Cari topik atau kata kunci…"
            className="rounded-full pl-11"
          />
        </div>
        {activeCategory ? (
          <input type="hidden" name="category" value={activeCategory} />
        ) : null}
      </form>

      <nav
        aria-label="Filter kategori artikel"
        className="flex flex-wrap gap-2 lg:justify-end"
      >
        <CategoryChip
          href={categoryHref(null, activeSearch)}
          active={!activeCategory}
          label="Semua"
        />
        {categories.map((category) => (
          <CategoryChip
            key={category.slug}
            href={categoryHref(category.slug, activeSearch)}
            active={category.slug === activeCategory}
            label={category.name}
          />
        ))}
      </nav>
    </div>
  );
}

function CategoryChip({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );
}