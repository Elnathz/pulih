"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/features/auth/use-session";
import { CommentThread } from "./comment-thread";
import {
  communityErrorMessage,
  useBlockUser,
  useBookmarkPost,
  useCommunityComments,
  useCommunityPost,
  useCommunityStatus,
  useCreateComment,
  useReportContent,
  useSupportPost,
} from "./community-api";
import {
  COMMENT_MAX_LENGTH,
  postStatusDescription,
  writeBlockReason,
  type CommunityComment,
  type CommunityPost,
  type ReportReasonCode,
} from "./constants";
import { PostCard } from "./post-card";
import { ReportDialog } from "./report-dialog";

interface PostDetailProps {
  postId: string;
}

type ReportTarget =
  | { kind: "post"; post: CommunityPost }
  | { kind: "comment"; comment: CommunityComment }
  | null;

/**
 * Post detail and comments (`WBS 3.3.1`, TDD 6.2). Comments use exactly one
 * reply level; a reply to a reply is rejected by the API with `422`.
 */
export function PostDetail({ postId }: PostDetailProps) {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const postQuery = useCommunityPost(userId, postId, enabled);
  const post = postQuery.data;
  const commentsEnabled = enabled && post?.status === "APPROVED";
  const commentsQuery = useCommunityComments(userId, postId, commentsEnabled);
  const statusQuery = useCommunityStatus(userId, enabled);

  const createComment = useCreateComment(userId, postId);
  const supportPost = useSupportPost(userId);
  const bookmarkPost = useBookmarkPost(userId);
  const blockUser = useBlockUser(userId);
  const reportContent = useReportContent(userId);

  const [body, setBody] = React.useState("");
  const [replyTo, setReplyTo] = React.useState<CommunityComment | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [reportTarget, setReportTarget] = React.useState<ReportTarget>(null);
  const [reportSubmitted, setReportSubmitted] = React.useState(false);

  const writeBlockedReason = writeBlockReason(statusQuery.data);
  const comments = React.useMemo(
    () => commentsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [commentsQuery.data],
  );

  if (session.loading || postQuery.isLoading) {
    return <LoadingState label="Memuat kiriman..." rows={4} />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membuka kiriman ini."
      />
    );
  }

  if (postQuery.isError || !post) {
    const notFound =
      postQuery.error &&
      typeof postQuery.error === "object" &&
      "status" in postQuery.error &&
      postQuery.error.status === 404;
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title={notFound ? "Kiriman tidak ditemukan" : "Kiriman gagal dimuat"}
          description={
            notFound
              ? "Kiriman mungkin sudah dihapus, belum disetujui, atau penulisnya kamu blokir."
              : communityErrorMessage(postQuery.error)
          }
          onRetry={notFound ? undefined : () => void postQuery.refetch()}
        />
        <Button asChild variant="outline" className="min-h-11 w-fit">
          <Link href="/cerita">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Ruang Cerita
          </Link>
        </Button>
      </div>
    );
  }

  const tooLong = body.length > COMMENT_MAX_LENGTH;
  const commentDisabled =
    Boolean(writeBlockedReason) ||
    createComment.isPending ||
    tooLong ||
    body.trim().length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/cerita"
          className="inline-flex min-h-11 w-fit items-center text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Kembali ke Ruang Cerita
        </Link>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          Kiriman
        </h1>
      </div>

      <PostCard
        post={post}
        showStatus={post.isOwner}
        busy={supportPost.isPending || bookmarkPost.isPending}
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
          setReportTarget({ kind: "post", post: item });
        }}
        onBlock={(item) =>
          blockUser.mutate(
            { targetUserId: item.authorId, blocked: true },
            {
              onSuccess: () =>
                setNotice(
                  `${item.authorUsername} diblokir. Kiriman dan komentarnya tidak muncul lagi untukmu.`,
                ),
            },
          )
        }
      />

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

      {post.status !== "APPROVED" ? (
        <div className="rounded-lg border border-border bg-muted p-4 text-sm text-muted-foreground">
          {postStatusDescription(post.status)} Komentar terbuka setelah kiriman
          tayang.
        </div>
      ) : (
        <>
          <section
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
            aria-labelledby="comment-form-title"
          >
            <div className="flex flex-col gap-1">
              <h2
                id="comment-form-title"
                className="text-base font-semibold text-foreground"
              >
                {replyTo
                  ? `Membalas ${replyTo.authorUsername}`
                  : "Tulis komentar"}
              </h2>
              <p className="text-sm text-muted-foreground">
                Maksimal {COMMENT_MAX_LENGTH} karakter. Komentar tampil setelah
                disetujui moderator.
              </p>
            </div>

            {writeBlockedReason ? (
              <p
                className="flex items-start gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground"
                role="status"
              >
                <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{writeBlockedReason}</span>
              </p>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="comment-body"
                className="text-sm font-medium text-foreground"
              >
                Komentar
              </label>
              <Textarea
                id="comment-body"
                value={body}
                rows={3}
                maxLength={COMMENT_MAX_LENGTH + 100}
                disabled={Boolean(writeBlockedReason) || createComment.isPending}
                aria-invalid={tooLong || undefined}
                aria-describedby="comment-body-help"
                placeholder={
                  replyTo
                    ? `Tanggapi ${replyTo.authorUsername} dengan singkat dan suportif.`
                    : "Tulis tanggapan yang suportif, tanpa tautan atau kontak."
                }
                onChange={(event) => setBody(event.target.value)}
              />
              <FieldMessage
                id="comment-body-help"
                invalid={tooLong}
                aria-live="polite"
              >
                {tooLong
                  ? `Kurangi ${body.length - COMMENT_MAX_LENGTH} karakter.`
                  : `${body.length}/${COMMENT_MAX_LENGTH} karakter`}
              </FieldMessage>
            </div>

            {createComment.isError ? (
              <FieldMessage invalid role="alert">
                {communityErrorMessage(createComment.error)}
              </FieldMessage>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {replyTo ? (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => setReplyTo(null)}
                  disabled={createComment.isPending}
                >
                  Batal membalas
                </Button>
              ) : null}
              <Button
                type="button"
                className="min-h-11"
                disabled={commentDisabled}
                onClick={() => {
                  createComment.mutate(
                    {
                      body,
                      ...(replyTo ? { parentId: replyTo.id } : {}),
                    },
                    {
                      onSuccess: () => {
                        setBody("");
                        setReplyTo(null);
                        setNotice(
                          "Komentar terkirim dan menunggu tinjauan moderator.",
                        );
                      },
                    },
                  );
                }}
              >
                {createComment.isPending ? "Mengirim..." : "Kirim komentar"}
              </Button>
            </div>
          </section>

          <section
            className="flex flex-col gap-4"
            aria-labelledby="comment-list-title"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="comment-list-title"
                className="text-lg font-semibold text-foreground"
              >
                Komentar
              </h2>
              <span className="text-sm text-muted-foreground">
                {post.commentCount}
              </span>
            </div>

            {commentsQuery.isLoading ? (
              <LoadingState label="Memuat komentar..." rows={3} />
            ) : commentsQuery.isError ? (
              <ErrorState
                title="Komentar gagal dimuat"
                description={communityErrorMessage(commentsQuery.error)}
                onRetry={() => void commentsQuery.refetch()}
              />
            ) : comments.length === 0 ? (
              <EmptyState
                title="Belum ada komentar"
                description="Jadi yang pertama menanggapi dengan dukungan. Komentar juga ditinjau moderator sebelum tayang."
              />
            ) : (
              <CommentThread
                comments={comments}
                onReply={(comment) => {
                  setReplyTo(comment);
                  document
                    .getElementById("comment-body")
                    ?.scrollIntoView?.({ block: "center" });
                }}
                onReport={(comment) => {
                  setReportSubmitted(false);
                  setReportTarget({ kind: "comment", comment });
                }}
                onBlock={(comment) =>
                  blockUser.mutate(
                    { targetUserId: comment.authorId, blocked: true },
                    {
                      onSuccess: () =>
                        setNotice(
                          `${comment.authorUsername} diblokir. Komentarnya tidak muncul lagi untukmu.`,
                        ),
                    },
                  )
                }
              />
            )}

            {commentsQuery.hasNextPage ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 w-full"
                disabled={commentsQuery.isFetchingNextPage}
                onClick={() => void commentsQuery.fetchNextPage()}
              >
                {commentsQuery.isFetchingNextPage
                  ? "Memuat..."
                  : "Muat komentar lain"}
              </Button>
            ) : null}
          </section>
        </>
      )}

      <ReportDialog
        open={Boolean(reportTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setReportTarget(null);
            setReportSubmitted(false);
          }
        }}
        targetLabel={reportTarget?.kind === "comment" ? "komentar" : "kiriman"}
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
              targetType: reportTarget.kind === "comment" ? "COMMENT" : "POST",
              targetId:
                reportTarget.kind === "comment"
                  ? reportTarget.comment.id
                  : reportTarget.post.id,
              reasonCode: reasonCode as ReportReasonCode,
              ...(note ? { note } : {}),
            },
            { onSuccess: () => setReportSubmitted(true) },
          );
        }}
      />
    </div>
  );
}
