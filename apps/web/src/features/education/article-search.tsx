import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ArticleCategory } from "@/lib/api/education";

interface ArticleSearchProps {
  categories: ArticleCategory[];
  activeCategory?: string;
  activeSearch?: string;
}

/**
 * Plain GET form: works without JavaScript, keeps the query in the URL so a
 * filtered list is shareable and bookmarkable (native platform over JS).
 */
export function ArticleSearch({
  categories,
  activeCategory,
  activeSearch,
}: ArticleSearchProps) {
  return (
    <form
      method="get"
      action="/edukasi"
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-end"
      role="search"
    >
      <div className="flex flex-1 flex-col gap-1.5">
        <label htmlFor="edukasi-cari" className="text-sm font-medium">
          Cari judul artikel
        </label>
        <Input
          id="edukasi-cari"
          name="search"
          type="search"
          defaultValue={activeSearch ?? ""}
          maxLength={80}
          placeholder="Contoh: dorongan"
        />
      </div>

      <div className="flex flex-col gap-1.5 sm:w-56">
        <label htmlFor="edukasi-kategori" className="text-sm font-medium">
          Kategori
        </label>
        <select
          id="edukasi-kategori"
          name="category"
          defaultValue={activeCategory ?? ""}
          className="min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <option value="">Semua kategori</option>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" className="sm:w-auto">
        Terapkan
      </Button>
    </form>
  );
}