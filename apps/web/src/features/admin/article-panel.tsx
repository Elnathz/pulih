"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink, FileText, Plus } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldMessage } from "@/components/ui/field-message";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ArticleBody } from "@/features/education/article-body";
import { ArticleCover } from "@/features/education/article-card";
import { formatDateTimeId } from "@/lib/format";
import {
  adminErrorMessage,
  useArticleCategories,
  useArticleTransition,
  useCreateArticle,
  useEditorialArticle,
  useEditorialArticles,
  useUpdateArticle,
} from "./admin-api";
import { ArticleForm, type ArticleFormValues } from "./article-form";
import {
  ARTICLE_REASON_MAX_LENGTH,
  ARTICLE_STATUS_OPTIONS,
  ARTICLE_TITLE_MAX_LENGTH,
  articleEditable,
  articleKindLabel,
  articlePublishable,
  articleStatusLabel,
  excerpt,
  type ArticleCategory,
  type ArticleSource,
  type ArticleStatus,
  type EditorialArticleDetail,
} from "./constants";

interface ArticlePanelProps {
  userId: string | null;
}

/**
 * Editorial workspace (`/admin/articles`, WBS 3.4.2). Article status changes
 * follow the API state machine: DRAFT/REVISION_REQUIRED → PENDING_REVIEW →
 * PUBLISHED (or REVISION_REQUIRED/REJECTED), then ARCHIVED. Publishing is
 * blocked while `requiresClinicalReview` is true because no clinical
 * verification workflow exists yet.
 */
export function ArticlePanel({ userId }: ArticlePanelProps) {
  const [status, setStatus] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [draftSeed, setDraftSeed] = React.useState<
    Partial<ArticleFormValues> | undefined
  >();
  const [notice, setNotice] = React.useState<string | null>(null);

  const articles = useEditorialArticles(userId, status);
  const categories = useArticleCategories(userId);
  const createArticle = useCreateArticle(userId);

  const items = React.useMemo(
    () => articles.data?.pages.flatMap((page) => page.items) ?? [],
    [articles.data],
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Editorial artikel">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-display text-base font-bold text-foreground sm:text-lg">
            Artikel edukasi
          </h2>
          <p className="text-xs text-muted-foreground">
            Tulis, tinjau, terbitkan, dan arsipkan artikel edukasi Pulih.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex w-full flex-col gap-1 sm:w-48">
            <label htmlFor="article-status" className="text-xs font-medium text-muted-foreground">
              Status
            </label>
            <Select
              id="article-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {ARTICLE_STATUS_OPTIONS.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <Button
            type="button"
            className="min-h-11 w-full gap-2 rounded-xl font-semibold shadow-[var(--control-shadow)] sm:w-auto"
            onClick={() => {
              createArticle.reset();
              setDraftSeed(undefined);
              setCreating(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tulis artikel
          </Button>
        </div>
      </div>

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-secondary px-4 py-3 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-10"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      {articles.isLoading ? (
        <LoadingState label="Memuat artikel..." rows={2} />
      ) : articles.isError ? (
        <ErrorState
          title="Daftar artikel gagal dimuat"
          description={adminErrorMessage(articles.error)}
          onRetry={() => void articles.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          title="Belum ada artikel"
          description="Mulai dengan menulis artikel baru."
        />
      ) : (
        <ul className="flex list-none flex-col gap-3">
          {items.map((article) => (
            <li key={article.id}>
              <article className="group grid min-w-0 gap-4 rounded-2xl border border-border/65 bg-card p-4 shadow-[0_12px_26px_-14px_rgba(24,71,53,0.14)] transition-[border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-[var(--card-shadow)] sm:p-5 lg:grid-cols-[8.5rem_minmax(0,1fr)]">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border/60 sm:aspect-[21/9] lg:aspect-auto lg:min-h-28">
                  <ArticleCover
                    slug={article.slug}
                    sizes="(min-width: 1024px) 136px, 100vw"
                    className="h-full w-full"
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-foreground">
                      {article.title}
                    </span>
                    <Badge variant="outline" className="rounded-full text-[11px]">
                      {articleStatusLabel(article.status)}
                    </Badge>
                    <Badge variant="secondary" className="rounded-full text-[11px]">
                      {articleKindLabel(article.kind)}
                    </Badge>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatDateTimeId(article.updatedAt)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {excerpt(article.summary)}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/65 pt-3">
                    <span className="text-xs text-muted-foreground">
                      {article.category.name} · revisi {article.revision}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {article.status === "PUBLISHED" ? (
                        <Button
                          asChild
                          size="sm"
                          variant="ghost"
                          className="min-h-10 gap-1.5 rounded-xl text-primary"
                        >
                          <Link href={`/edukasi/${article.slug}`} target="_blank">
                            <span>Lihat publik</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="min-h-10 rounded-xl"
                        onClick={() => setSelectedId(article.id)}
                      >
                        Buka artikel
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {articles.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={articles.isFetchingNextPage}
          onClick={() => void articles.fetchNextPage()}
        >
          {articles.isFetchingNextPage ? "Memuat..." : "Muat artikel lain"}
        </Button>
      ) : null}

      <CreateArticleDialog
        key={`create-${creating ? "open" : "closed"}-${draftSeed?.slug ?? "blank"}`}
        open={creating}
        categories={categories.data ?? []}
        initial={draftSeed}
        onClose={() => setCreating(false)}
        submitting={createArticle.isPending}
        errorMessage={
          createArticle.isError ? adminErrorMessage(createArticle.error) : null
        }
        onSubmit={(values) => {
          createArticle.mutate(values, {
            onSuccess: () => {
              setCreating(false);
              setDraftSeed(undefined);
              setNotice("Artikel dibuat sebagai draf.");
            },
          });
        }}
      />

      <ArticleDetailDialog
        key={`detail-${selectedId ?? "none"}`}
        userId={userId}
        articleId={selectedId}
        categories={categories.data ?? []}
        onClose={() => setSelectedId(null)}
        onNotice={(message) => setNotice(message)}
        onDuplicateDraft={(values) => {
          createArticle.reset();
          setSelectedId(null);
          setDraftSeed({
            ...values,
            slug: duplicateSlug(values.slug),
            title: `${values.title} (salinan)`.slice(0, ARTICLE_TITLE_MAX_LENGTH),
          });
          setCreating(true);
          setNotice("Draf salinan disiapkan. Tinjau lalu simpan sebagai draf baru.");
        }}
      />
    </section>
  );
}

interface CreateArticleDialogProps {
  open: boolean;
  categories: readonly ArticleCategory[];
  initial?: Partial<ArticleFormValues>;
  onClose: () => void;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (values: ArticleFormValues) => void;
}

function CreateArticleDialog({
  open,
  categories,
  initial,
  onClose,
  submitting,
  errorMessage,
  onSubmit,
}: CreateArticleDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <div className="flex flex-col gap-1">
          <DialogTitle>
            {initial ? "Draf salinan artikel" : "Tulis artikel baru"}
          </DialogTitle>
          <DialogDescription>
            {initial
              ? "Isi disalin dari artikel tayang. Sesuaikan perubahan, lalu simpan sebagai draf baru."
              : "Artikel disimpan sebagai draf. Ajukan tinjauan setelah sumber lengkap."}
          </DialogDescription>
        </div>
        <ArticleForm
          categories={categories}
          initial={initial}
          submitLabel="Simpan draf"
          submitting={submitting}
          errorMessage={errorMessage}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}

interface ArticleDetailDialogProps {
  userId: string | null;
  articleId: string | null;
  categories: readonly ArticleCategory[];
  onClose: () => void;
  onNotice: (message: string) => void;
  onDuplicateDraft: (values: ArticleFormValues) => void;
}

function ArticleDetailDialog({
  userId,
  articleId,
  categories,
  onClose,
  onNotice,
  onDuplicateDraft,
}: ArticleDetailDialogProps) {
  const detail = useEditorialArticle(userId, articleId);
  const update = useUpdateArticle(userId);
  const transition = useArticleTransition(userId);
  const [editing, setEditing] = React.useState(false);

  return (
    <Dialog
      open={Boolean(articleId)}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <div className="flex flex-col gap-1">
          <DialogTitle>Detail artikel</DialogTitle>
          <DialogDescription>
            Setiap perubahan status tercatat di audit log.
          </DialogDescription>
        </div>

        {detail.isLoading ? (
          <LoadingState label="Memuat artikel..." rows={3} />
        ) : detail.isError ? (
          <ErrorState
            title="Artikel gagal dimuat"
            description={adminErrorMessage(detail.error)}
            onRetry={() => void detail.refetch()}
          />
        ) : detail.data ? (
          editing ? (
            <ArticleForm
              initial={toFormValues(detail.data)}
              categories={categories}
              submitLabel="Simpan perubahan"
              submitting={update.isPending}
              errorMessage={update.isError ? adminErrorMessage(update.error) : null}
              onSubmit={(values) => {
                update.mutate(
                  { ...values, id: detail.data.id, revision: detail.data.revision },
                  {
                    onSuccess: () => {
                      setEditing(false);
                      onNotice("Perubahan tersimpan. Revisi artikel bertambah.");
                    },
                  },
                );
              }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <ArticleDetailBody
              article={detail.data}
              submitting={transition.isPending}
              errorMessage={
                transition.isError ? adminErrorMessage(transition.error) : null
              }
              onEdit={() => {
                update.reset();
                setEditing(true);
              }}
              onDuplicateDraft={() => onDuplicateDraft(toFormValues(detail.data))}
              onTransition={(input) => {
                transition.mutate(
                  { articleId: detail.data.id, transition: input },
                  {
                    onSuccess: () => {
                      onNotice("Status artikel diperbarui.");
                    },
                  },
                );
              }}
            />
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function duplicateSlug(slug: string): string {
  const suffix = "-salinan";
  const base = slug.slice(0, 64 - suffix.length).replace(/-+$/, "");
  return `${base}${suffix}`;
}

function toFormValues(article: EditorialArticleDetail): ArticleFormValues {
  return {
    slug: article.slug,
    kind: article.kind,
    category: article.category.slug,
    title: article.title,
    summary: article.summary,
    body: article.body,
    sources: article.sources as ArticleSource[],
    requiresClinicalReview: article.requiresClinicalReview,
  };
}

interface ArticleDetailBodyProps {
  article: EditorialArticleDetail;
  submitting: boolean;
  errorMessage: string | null;
  onEdit: () => void;
  onDuplicateDraft: () => void;
  onTransition: (
    input:
      | { action: "submit-review"; revision: number }
      | {
          action: "review";
          revision: number;
          decision: Extract<ArticleStatus, "REVISION_REQUIRED" | "REJECTED">;
          reason: string;
        }
      | { action: "publish"; revision: number }
      | { action: "archive"; revision: number; reason: string },
  ) => void;
}

function ArticleDetailBody({
  article,
  submitting,
  errorMessage,
  onEdit,
  onDuplicateDraft,
  onTransition,
}: ArticleDetailBodyProps) {
  const [reviewDecision, setReviewDecision] =
    React.useState<Extract<ArticleStatus, "REVISION_REQUIRED" | "REJECTED">>(
      "REVISION_REQUIRED",
    );
  const [reason, setReason] = React.useState("");
  const [confirmed, setConfirmed] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);

  const reasonValid =
    reason.trim().length >= 1 && reason.trim().length <= ARTICLE_REASON_MAX_LENGTH;
  const publishable = articlePublishable(article);

  return (
    <div className="flex flex-col gap-5">
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border/65 bg-secondary">
        <ArticleCover
          slug={article.slug}
          sizes="(min-width: 768px) 620px, 100vw"
          className="h-full w-full"
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="rounded-full text-[11px]">
            {articleStatusLabel(article.status)}
          </Badge>
          <Badge variant="secondary" className="rounded-full text-[11px]">
            {articleKindLabel(article.kind)}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {article.category.name} · revisi {article.revision}
          </span>
          {article.status === "PUBLISHED" ? (
            <Link
              href={`/edukasi/${article.slug}`}
              target="_blank"
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-primary underline underline-offset-4 hover:text-primary/80"
            >
              <span>Lihat halaman publik</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <h3 className="font-display text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
          {article.title}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {article.summary}
        </p>
      </div>

      <div className="rounded-xl border border-border/65 bg-background/75 p-4 text-sm leading-relaxed text-foreground sm:p-5">
        <ArticleBody body={article.body} />
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/35 p-3.5 text-xs text-muted-foreground">
        <span>Slug: {article.slug}</span>
        {article.sources.length === 0 ? (
          <span>Sumber: belum ada</span>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-foreground">Sumber rujukan</span>
            <ul className="flex list-none flex-col gap-1">
              {article.sources.map((source) => (
                <li key={`${source.publisher}-${source.title}`}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
                  >
                    <span>
                      {source.publisher} ({source.title})
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {article.requiresClinicalReview ? (
          <span className="text-destructive">
            Artikel ini ditandai butuh tinjauan klinis. Penerbitan diblokir sampai
            alur verifikasi klinis tersedia.
          </span>
        ) : null}
        {article.reviewReason ? (
          <span>Alasan tinjauan terakhir: {article.reviewReason}</span>
        ) : null}
      </div>

      {articleEditable(article.status) ? (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-11"
            disabled={submitting}
            onClick={onEdit}
          >
            Sunting
          </Button>
          <Button
            type="button"
            size="sm"
            className="min-h-11"
            disabled={submitting}
            onClick={() =>
              onTransition({ action: "submit-review", revision: article.revision })
            }
          >
            Ajukan tinjauan
          </Button>
        </div>
      ) : null}

      {article.status === "PENDING_REVIEW" ? (
        <div className="flex flex-col gap-3 border-t border-border pt-3">
          <p className="text-sm font-medium text-foreground">Tinjau artikel</p>

          {publishable ? (
            <div className="flex flex-col gap-2 rounded-md border border-border p-3">
              <label className="flex items-start gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  className="mt-1 size-5 rounded border border-input"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                />
                Saya sudah memastikan artikel ini tidak memuat saran medis dan
                sumbernya lengkap.
              </label>
              <div>
                <Button
                  type="button"
                  size="sm"
                  className="min-h-11"
                  disabled={submitting || !confirmed}
                  onClick={() =>
                    onTransition({ action: "publish", revision: article.revision })
                  }
                >
                  Terbitkan
                </Button>
              </div>
            </div>
          ) : (
            <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
              Artikel belum bisa diterbitkan: butuh sumber, atau masih ditandai
              perlu tinjauan klinis.
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="article-review-decision"
              className="text-sm font-medium text-foreground"
            >
              Atau kembalikan ke penulis
            </label>
            <Select
              id="article-review-decision"
              value={reviewDecision}
              onChange={(event) =>
                setReviewDecision(
                  event.target.value as Extract<
                    ArticleStatus,
                    "REVISION_REQUIRED" | "REJECTED"
                  >,
                )
              }
            >
              <option value="REVISION_REQUIRED">Minta revisi</option>
              <option value="REJECTED">Tolak</option>
            </Select>
            <Textarea
              aria-label="Alasan tinjauan"
              rows={3}
              value={reason}
              maxLength={ARTICLE_REASON_MAX_LENGTH + 50}
              aria-invalid={Boolean(localError) || undefined}
              onChange={(event) => {
                setReason(event.target.value);
                setLocalError(null);
              }}
            />
            <FieldMessage invalid={Boolean(localError)}>
              {localError ?? `${reason.trim().length}/${ARTICLE_REASON_MAX_LENGTH} karakter.`}
            </FieldMessage>
            <div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="min-h-11"
                disabled={submitting}
                onClick={() => {
                  if (!reasonValid) {
                    setLocalError("Alasan wajib diisi, maksimal 300 karakter.");
                    return;
                  }
                  onTransition({
                    action: "review",
                    revision: article.revision,
                    decision: reviewDecision,
                    reason: reason.trim(),
                  });
                }}
              >
                Simpan tinjauan
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {article.status === "PUBLISHED" ? (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <p className="text-sm text-muted-foreground">
            Artikel tayang dikunci agar isi publik selalu cocok dengan revisi
            yang lolos tinjauan dua admin. Untuk perubahan substansi, buat draf
            pengganti, tinjau ulang oleh admin berbeda, lalu arsipkan versi ini.
          </p>
          <div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-11"
              disabled={submitting}
              onClick={onDuplicateDraft}
            >
              Buat draf salinan
            </Button>
          </div>
          <label htmlFor="article-archive-reason" className="text-sm font-medium text-foreground">
            Alasan arsip
          </label>
          <Textarea
            id="article-archive-reason"
            rows={2}
            value={reason}
            maxLength={ARTICLE_REASON_MAX_LENGTH + 50}
            onChange={(event) => setReason(event.target.value)}
          />
          <div>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              className="min-h-11"
              disabled={submitting}
              onClick={() => {
                if (!reasonValid) {
                  setLocalError("Alasan wajib diisi, maksimal 300 karakter.");
                  return;
                }
                onTransition({
                  action: "archive",
                  revision: article.revision,
                  reason: reason.trim(),
                });
              }}
            >
              Arsipkan artikel
            </Button>
          </div>
        </div>
      ) : null}

      {localError && article.status !== "PENDING_REVIEW" ? (
        <FieldMessage invalid role="alert">
          {localError}
        </FieldMessage>
      ) : null}
      {errorMessage ? (
        <FieldMessage invalid role="alert">
          {errorMessage}
        </FieldMessage>
      ) : null}
    </div>
  );
}