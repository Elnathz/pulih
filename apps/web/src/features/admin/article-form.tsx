"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ARTICLE_BODY_MAX_LENGTH,
  ARTICLE_SUMMARY_MAX_LENGTH,
  ARTICLE_TITLE_MAX_LENGTH,
  articleTextHasUnsupportedMarkup,
  isValidSlug,
  type ArticleCategory,
  type ArticleKind,
  type ArticleSource,
} from "./constants";

export interface ArticleFormValues {
  slug: string;
  kind: ArticleKind;
  category: string;
  title: string;
  summary: string;
  body: string;
  sources: ArticleSource[];
  requiresClinicalReview: boolean;
}

interface ArticleFormProps {
  initial?: Partial<ArticleFormValues>;
  categories: readonly ArticleCategory[];
  submitLabel: string;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (values: ArticleFormValues) => void;
  onCancel?: () => void;
}

const MAX_SOURCES = 12;

function emptySource(): ArticleSource {
  return { title: "", publisher: "", url: "" };
}

/**
 * Shared create/edit form for `POST /admin/articles` and `PATCH /admin/articles/:id`.
 * Client validation mirrors the DTO (`article.dto.ts`): slug pattern, source
 * count, and the API's rejection of `<`, `>` and bare URLs in article text.
 */
export function ArticleForm({
  initial,
  categories,
  submitLabel,
  submitting,
  errorMessage,
  onSubmit,
  onCancel,
}: ArticleFormProps) {
  const [slug, setSlug] = React.useState(initial?.slug ?? "");
  const [kind, setKind] = React.useState<ArticleKind>(initial?.kind ?? "INTERNAL");
  const [category, setCategory] = React.useState(
    initial?.category ?? categories[0]?.slug ?? "",
  );
  const [title, setTitle] = React.useState(initial?.title ?? "");
  const [summary, setSummary] = React.useState(initial?.summary ?? "");
  const [body, setBody] = React.useState(initial?.body ?? "");
  const [sources, setSources] = React.useState<ArticleSource[]>(
    initial?.sources && initial.sources.length > 0
      ? initial.sources
      : [emptySource()],
  );
  const [requiresClinicalReview, setRequiresClinicalReview] = React.useState(
    initial?.requiresClinicalReview ?? false,
  );
  const [error, setError] = React.useState<string | null>(null);

  const trimmedSources = sources
    .map((source) => ({
      title: source.title.trim(),
      publisher: source.publisher.trim(),
      url: source.url.trim(),
    }))
    .filter((source) => source.title || source.publisher || source.url);

  function updateSource(index: number, patch: Partial<ArticleSource>) {
    setSources((current) =>
      current.map((source, position) =>
        position === index ? { ...source, ...patch } : source,
      ),
    );
  }

  function validate(): string | null {
    if (!isValidSlug(slug.trim())) {
      return "Slug wajib huruf kecil, angka, dan tanda hubung, contoh: mengenal-jeda.";
    }
    if (!category) return "Pilih kategori artikel.";
    if (!title.trim()) return "Judul wajib diisi.";
    if (!summary.trim()) return "Ringkasan wajib diisi.";
    if (!body.trim()) return "Isi artikel wajib diisi.";
    if (trimmedSources.length === 0) {
      return "Tambahkan minimal satu sumber tepercaya sebelum mengajukan tinjauan.";
    }
    if (trimmedSources.length > MAX_SOURCES) {
      return `Maksimal ${MAX_SOURCES} sumber.`;
    }
    for (const source of trimmedSources) {
      if (!source.title || !source.publisher || !source.url) {
        return "Setiap sumber butuh judul, penerbit, dan URL https.";
      }
      if (!/^https:\/\//i.test(source.url)) {
        return "URL sumber harus diawali https://.";
      }
    }
    for (const value of [title, summary, body]) {
      if (articleTextHasUnsupportedMarkup(value)) {
        return "Teks artikel tidak boleh memuat <, >, atau tautan mentah. Taruh tautan di kolom sumber.";
      }
    }
    return null;
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const message = validate();
        if (message) {
          setError(message);
          return;
        }
        setError(null);
        onSubmit({
          slug: slug.trim(),
          kind,
          category,
          title: title.trim(),
          summary: summary.trim(),
          body: body.trim(),
          sources: trimmedSources,
          requiresClinicalReview,
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="article-slug" className="text-sm font-medium text-foreground">
            Slug
          </label>
          <Input
            id="article-slug"
            value={slug}
            placeholder="mengenal-jeda"
            autoComplete="off"
            onChange={(event) => setSlug(event.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="article-kind" className="text-sm font-medium text-foreground">
            Jenis
          </label>
          <Select
            id="article-kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as ArticleKind)}
          >
            <option value="INTERNAL">Internal</option>
            <option value="EXTERNAL">Eksternal</option>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="article-category" className="text-sm font-medium text-foreground">
            Kategori
          </label>
          <Select
            id="article-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.length === 0 ? (
              <option value="">Kategori belum termuat</option>
            ) : null}
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2 pt-6">
          <input
            id="article-clinical"
            type="checkbox"
            className="size-5 rounded border border-input"
            checked={requiresClinicalReview}
            onChange={(event) => setRequiresClinicalReview(event.target.checked)}
          />
          <label htmlFor="article-clinical" className="text-sm text-foreground">
            Butuh tinjauan klinis
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="article-title" className="text-sm font-medium text-foreground">
          Judul
        </label>
        <Input
          id="article-title"
          value={title}
          maxLength={ARTICLE_TITLE_MAX_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="article-summary" className="text-sm font-medium text-foreground">
          Ringkasan
        </label>
        <Textarea
          id="article-summary"
          rows={2}
          value={summary}
          maxLength={ARTICLE_SUMMARY_MAX_LENGTH}
          onChange={(event) => setSummary(event.target.value)}
        />
        <FieldMessage>
          {summary.length}/{ARTICLE_SUMMARY_MAX_LENGTH} karakter.
        </FieldMessage>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="article-body" className="text-sm font-medium text-foreground">
          Isi artikel
        </label>
        <Textarea
          id="article-body"
          rows={12}
          value={body}
          maxLength={ARTICLE_BODY_MAX_LENGTH}
          onChange={(event) => setBody(event.target.value)}
        />
        <FieldMessage>
          {body.length}/{ARTICLE_BODY_MAX_LENGTH} karakter. Teks biasa saja, tanpa
          HTML. Jangan menulis instruksi medis.
        </FieldMessage>
      </div>

      <fieldset className="flex flex-col gap-3 rounded-lg border border-border p-3">
        <legend className="px-1 text-sm font-medium text-foreground">Sumber</legend>
        {sources.map((source, index) => (
          <div key={index} className="flex flex-col gap-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                aria-label={`Judul sumber ${index + 1}`}
                placeholder="Judul sumber"
                value={source.title}
                onChange={(event) => updateSource(index, { title: event.target.value })}
              />
              <Input
                aria-label={`Penerbit sumber ${index + 1}`}
                placeholder="Penerbit"
                value={source.publisher}
                onChange={(event) =>
                  updateSource(index, { publisher: event.target.value })
                }
              />
            </div>
            <div className="flex gap-2">
              <Input
                aria-label={`URL sumber ${index + 1}`}
                placeholder="https://contoh.org/artikel"
                value={source.url}
                onChange={(event) => updateSource(index, { url: event.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Hapus sumber ${index + 1}`}
                disabled={sources.length === 1}
                onClick={() =>
                  setSources((current) =>
                    current.filter((_, position) => position !== index),
                  )
                }
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ))}
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 gap-2"
            disabled={sources.length >= MAX_SOURCES}
            onClick={() => setSources((current) => [...current, emptySource()])}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah sumber
          </Button>
        </div>
      </fieldset>

      {error ? (
        <FieldMessage invalid role="alert">
          {error}
        </FieldMessage>
      ) : null}
      {errorMessage ? (
        <FieldMessage invalid role="alert">
          {errorMessage}
        </FieldMessage>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={onCancel}
          >
            Batal
          </Button>
        ) : null}
        <Button type="submit" className="min-h-11" disabled={submitting}>
          {submitting ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}