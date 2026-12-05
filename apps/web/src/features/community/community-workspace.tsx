"use client";

import * as React from "react";
import { Bookmark, MessageSquare, ShieldAlert, Users } from "lucide-react";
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
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import { useSession } from "@/features/auth/use-session";
import {
  communityErrorMessage,
  useBlockUser,
  useBookmarkPost,
  useCommunityBlocks,
  useCommunityFeed,
  useCommunityStatus,
  useCreatePost,
  useDeletePost,
  useMyPosts,
  useReportContent,
  useSupportPost,
  useUpdatePost,
  type FeedFilters,
} from "./community-api";
import { BlockListPanel } from "./block-list";
import {
  POST_CATEGORIES,
  writeBlockReason,
  type CommunityPost,
  type CommunityPostCategory,
  type ReportReasonCode,
} from "./constants";
import { PostCard } from "./post-card";
import { PostComposer } from "./post-composer";
import { ReportDialog } from "./report-dialog";

const TABS: readonly TabItem[] = [
  { id: "feed", label: "Feed" },
  { id: "mine", label: "Kiriman Saya" },
  { id: "blocks", label: "Blokir" },
];

const CATEGORY_FILTERS: ReadonlyArray<{
  value: CommunityPostCategory | "ALL";
  label: string;
}> = [
  { value: "ALL", label: "Semua" },
  ...POST_CATEGORIES.map((item) => ({
    value: item.value,
    label: item.label,
  })),
];

type ReportTarget = CommunityPost | null;

/**
 * Ruang Cerita workspace (`WBS 3.3.1`, PRD F02, TDD 4.4).
 *
 * Text-only feed with manual moderation: the kill switch and suspension banner
 * come from `GET /community/status`, the composer is closed while either is
 * active, and every new post or comment starts as `PENDING`.
 */
export function CommunityWorkspace() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const [tab, setTab] = React.useState("feed");
  const [categoryFilter, setCategoryFilter] =
    React.useState<CommunityPostCategory | "ALL">("ALL");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  // Bumped after a successful submit to remount the composer with empty fields.
  const [composerKey, setComposerKey] = React.useState(0);
  const [editing, setEditing] = React.useState<CommunityPost | null>(null);
  const [deleting, setDeleting] = React.useState<CommunityPost | null>(null);
  const [reportTarget, setReportTarget] = React.useState<ReportTarget>(null);
  const [reportSubmitted, setReportSubmitted] = React.useState(false);

  const filters: FeedFilters = {
    ...(categoryFilter === "ALL" ? {} : { category: categoryFilter }),
    ...(savedOnly ? { bookmarkedOnly: true } : {}),
  };

  const statusQuery = useCommunityStatus(userId, enabled);
  const feedQuery = useCommunityFeed(userId, filters, enabled && tab === "feed");
  const mineQuery = useMyPosts(userId, enabled && tab === "mine");
  const blocksQuery = useCommunityBlocks(userId, enabled && tab === "blocks");

  const createPost = useCreatePost(userId);
  const updatePost = useUpdatePost(userId);
  const deletePost = useDeletePost(userId);
  const supportPost = useSupportPost(userId);
  const bookmarkPost = useBookmarkPost(userId);
  const blockUser = useBlockUser(userId);
  const reportContent = useReportContent(userId);

  const writeBlockedReason = writeBlockReason(statusQuery.data);

  const feedPosts = React.useMemo(
    () => feedQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [feedQuery.data],
  );
  const myPosts = React.useMemo(
    () => mineQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [mineQuery.data],
  );

  function handleBlock(targetUserId: string, username: string) {
    blockUser.mutate(
      { targetUserId, blocked: true },
      {
        onSuccess: () => {
          setNotice(
            `${username} diblokir. Kiriman dan komentarnya tidak akan muncul lagi untukmu.`,
          );
        },
      },
    );
  }

  const supportBusy =
    supportPost.isPending || bookmarkPost.isPending;

  if (session.loading) {
    return <LoadingState label="Menyiapkan Ruang Cerita..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membaca dan menulis di Ruang Cerita."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Ruang Cerita
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Cerita berbasis teks dari sesama pejuang pemulihan. Setiap kiriman
          ditinjau moderator sebelum tayang, tanpa pesan pribadi dan tanpa
          gambar.
        </p>
      </header>

      {statusQuery.isError ? (
        <ErrorState
          title="Status Ruang Cerita gagal dimuat"
          description={communityErrorMessage(statusQuery.error)}
          onRetry={() => void statusQuery.refetch()}
        />
      ) : null}

      {writeBlockedReason ? (
        <div
          className="flex items-start gap-3 rounded-lg border border-border bg-muted p-4"
          role="status"
        >
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-foreground"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-foreground">
              Fitur tulis sedang ditutup
            </p>
            <p className="text-sm text-muted-foreground">
              {writeBlockedReason}
            </p>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-4 text-sm text-secondary-foreground"
          role="status"
        >
          <span>{notice}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11"
            onClick={() => setNotice(null)}
          >
            Tutup
          </Button>
        </div>
      ) : null}

      {tab === "feed" ? (
        editing ? (
          <PostComposer
            key={editing.id}
            writeBlockedReason={writeBlockedReason}
            submitting={updatePost.isPending}
            errorMessage={
              updatePost.isError
                ? communityErrorMessage(updatePost.error)
                : null
            }
            initialCategory={editing.category}
            initialBody={editing.body}
            submitLabel="Simpan dan kirim ulang"
            onCancel={() => setEditing(null)}
            onSubmit={({ category, body }) => {
              updatePost.mutate(
                {
                  postId: editing.id,
                  revision: editing.revision,
                  category,
                  body,
                },
                {
                  onSuccess: () => {
                    setEditing(null);
                    setNotice(
                      "Kiriman diperbarui dan dikirim ulang ke antrean moderasi.",
                    );
                    setTab("mine");
                  },
                },
              );
            }}
          />
        ) : (
          <PostComposer
            key={composerKey}
            writeBlockedReason={writeBlockedReason}
            submitting={createPost.isPending}
            errorMessage={
              createPost.isError ? communityErrorMessage(createPost.error) : null
            }
            onSubmit={({ category, body }) => {
              createPost.mutate(
                { category, body },
                {
                  onSuccess: () => {
                    setComposerKey((key) => key + 1);
                    setNotice(
                      "Kiriman terkirim dan menunggu tinjauan moderator. Pantau statusnya di tab Kiriman Saya.",
                    );
                    setTab("mine");
                  },
                },
              );
            }}
          />
        )
      ) : null}

      <Tabs items={TABS} value={tab} onValueChange={setTab} idPrefix="cerita">
        <div {...getTabPanelProps("cerita", "feed", tab === "feed")}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Saring feed berdasarkan kategori"
              >
                {CATEGORY_FILTERS.map((filter) => {
                  const active = categoryFilter === filter.value;
                  return (
                    <Button
                      key={filter.value}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "outline"}
                      className="min-h-11"
                      aria-pressed={active}
                      onClick={() => setCategoryFilter(filter.value)}
                    >
                      {filter.label}
                    </Button>
                  );
                })}
              </div>
              <div>
                <Button
                  type="button"
                  size="sm"
                  variant={savedOnly ? "default" : "outline"}
                  className="min-h-11 gap-2"
                  aria-pressed={savedOnly}
                  onClick={() => setSavedOnly((value) => !value)}
                >
                  <Bookmark
                    className="h-4 w-4"
                    aria-hidden="true"
                    fill={savedOnly ? "currentColor" : "none"}
                  />
                  Hanya yang disimpan
                </Button>
              </div>
            </div>

            {feedQuery.isLoading ? (
              <LoadingState label="Memuat feed Ruang Cerita..." rows={4} />
            ) : feedQuery.isError ? (
              <ErrorState
                title="Feed gagal dimuat"
                description={communityErrorMessage(feedQuery.error)}
                onRetry={() => void feedQuery.refetch()}
              />
            ) : feedPosts.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
                title={
                  savedOnly
                    ? "Belum ada kiriman yang kamu simpan"
                    : "Belum ada kiriman yang tayang"
                }
                description={
                  savedOnly
                    ? "Tekan Simpan pada kiriman yang ingin kamu baca lagi nanti."
                    : "Semua kiriman baru menunggu tinjauan moderator. Coba lagi sebentar lagi, atau tulis cerita pertamamu di atas."
                }
              />
            ) : (
              <ul className="flex list-none flex-col gap-4">
                {feedPosts.map((post) => (
                  <li key={post.id} className="min-w-0">
                    <PostCard
                      post={post}
                      busy={supportBusy}
                      onToggleSupport={(item) =>
                        supportPost.mutate({
                          postId: item.id,
                          supported: !item.supportedByMe,
                        })
                      }
                      onToggleBookmark={(item) =>
                        bookmarkPost.mutate({
                          postId: item.id,
                          bookmarked: !item.bookmarkedByMe,
                        })
                      }
                      onReport={(item) => {
                        setReportSubmitted(false);
                        setReportTarget(item);
                      }}
                      onBlock={(item) =>
                        handleBlock(item.authorId, item.authorUsername)
                      }
                      onEdit={(item) => setEditing(item)}
                      onDelete={(item) => setDeleting(item)}
                    />
                  </li>
                ))}
              </ul>
            )}

            {feedQuery.hasNextPage ? (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full"
                  disabled={feedQuery.isFetchingNextPage}
                  onClick={() => void feedQuery.fetchNextPage()}
                >
                  {feedQuery.isFetchingNextPage
                    ? "Memuat..."
                    : "Muat kiriman lain"}
                </Button>
              </div>
            ) : null}
          </div>
        </div>

        <div {...getTabPanelProps("cerita", "mine", tab === "mine")}>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Status kirimanmu: menunggu tinjauan, tayang, tidak diloloskan, atau
              dihapus. Menyunting kiriman mengirimnya kembali ke antrean.
            </p>

            {mineQuery.isLoading ? (
              <LoadingState label="Memuat kirimanmu..." rows={3} />
            ) : mineQuery.isError ? (
              <ErrorState
                title="Kirimanmu gagal dimuat"
                description={communityErrorMessage(mineQuery.error)}
                onRetry={() => void mineQuery.refetch()}
              />
            ) : myPosts.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" aria-hidden="true" />}
                title="Kamu belum menulis apa pun"
                description="Kiriman pertama bisa dimulai dari hal kecil: satu hari yang berhasil kamu lewati."
                action={
                  <Button
                    type="button"
                    className="min-h-11"
                    onClick={() => setTab("feed")}
                  >
                    Tulis di feed
                  </Button>
                }
              />
            ) : (
              <ul className="flex list-none flex-col gap-4">
                {myPosts.map((post) => (
                  <li key={post.id} className="min-w-0">
                    <PostCard
                      post={post}
                      showStatus
                      interactive={post.status === "APPROVED"}
                      onEdit={(item) => {
                        setEditing(item);
                        setTab("feed");
                      }}
                      onDelete={(item) => setDeleting(item)}
                    />
                  </li>
                ))}
              </ul>
            )}

            {mineQuery.hasNextPage ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                disabled={mineQuery.isFetchingNextPage}
                onClick={() => void mineQuery.fetchNextPage()}
              >
                {mineQuery.isFetchingNextPage
                  ? "Memuat..."
                  : "Muat kiriman lain"}
              </Button>
            ) : null}
          </div>
        </div>

        <div {...getTabPanelProps("cerita", "blocks", tab === "blocks")}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-foreground">
                Daftar blokir
              </h2>
              <p className="text-sm text-muted-foreground">
                Blokir berlaku dua arah: kamu tidak melihat kiriman mereka, dan
                mereka tidak melihat kirimanmu.
              </p>
            </div>
            <BlockListPanel
              blocks={blocksQuery.data}
              isLoading={blocksQuery.isLoading}
              error={blocksQuery.isError ? blocksQuery.error : null}
              onRetry={() => void blocksQuery.refetch()}
              busyId={
                blockUser.isPending
                  ? (blockUser.variables?.targetUserId ?? null)
                  : null
              }
              onUnblock={(blockedUserId) =>
                blockUser.mutate(
                  { targetUserId: blockedUserId, blocked: false },
                  {
                    onSuccess: () =>
                      setNotice("Blokir dibuka. Kiriman mereka muncul lagi."),
                  },
                )
              }
            />
            {blockUser.isError ? (
              <p className="text-sm text-destructive" role="alert">
                {communityErrorMessage(blockUser.error)}
              </p>
            ) : null}
          </div>
        </div>
      </Tabs>

      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Hapus kiriman ini?</DialogTitle>
          <DialogDescription>
            Kiriman akan hilang dari feed dan tidak bisa dipulihkan. Komentar
            yang sudah ada ikut tidak tampil.
          </DialogDescription>
          {deletePost.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {communityErrorMessage(deletePost.error)}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setDeleting(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              disabled={deletePost.isPending}
              onClick={() => {
                if (!deleting) return;
                deletePost.mutate(deleting.id, {
                  onSuccess: () => {
                    setDeleting(null);
                    setNotice("Kiriman dihapus.");
                  },
                });
              }}
            >
              {deletePost.isPending ? "Menghapus..." : "Hapus kiriman"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ReportDialog
        open={Boolean(reportTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setReportTarget(null);
            setReportSubmitted(false);
          }
        }}
        targetLabel="kiriman"
        submitting={reportContent.isPending}
        submitted={reportSubmitted}
        errorMessage={
          reportContent.isError
            ? communityErrorMessage(reportContent.error)
            : null
        }
        onSubmit={({ reasonCode, note }) => {
          if (!reportTarget) return;
          reportContent.mutate(
            {
              targetType: "POST",
              targetId: reportTarget.id,
              reasonCode: reasonCode as ReportReasonCode,
              ...(note ? { note } : {}),
            },
            { onSuccess: () => setReportSubmitted(true) },
          );
        }}
      />

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Badge variant="outline">Teks saja</Badge>
        <Badge variant="outline">Tanpa pesan pribadi</Badge>
        <Badge variant="outline">Ditinjau sebelum tayang</Badge>
      </div>
    </div>
  );
}
