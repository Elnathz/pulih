"use client";

import { CornerDownRight, Flag, UserX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  buildCommentTree,
  formatRelativeId,
  postStatusLabel,
  type CommunityComment,
} from "./constants";

interface CommentThreadProps {
  comments: readonly CommunityComment[];
  onReply?: (comment: CommunityComment) => void;
  onReport?: (comment: CommunityComment) => void;
  onBlock?: (comment: CommunityComment) => void;
  /** Pending/rejected own comments are shown with a status label. */
  showStatus?: boolean;
}

function CommentActions({
  comment,
  isReply,
  onReply,
  onReport,
  onBlock,
}: {
  comment: CommunityComment;
  isReply: boolean;
  onReply?: (comment: CommunityComment) => void;
  onReport?: (comment: CommunityComment) => void;
  onBlock?: (comment: CommunityComment) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {onReply && !isReply ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 gap-1 px-2"
          onClick={() => onReply(comment)}
        >
          <CornerDownRight className="h-4 w-4" aria-hidden="true" />
          Balas
        </Button>
      ) : null}
      {onReport && !comment.isOwner ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 gap-1 px-2"
          onClick={() => onReport(comment)}
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          Laporkan
        </Button>
      ) : null}
      {onBlock && !comment.isOwner ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 gap-1 px-2"
          onClick={() => onBlock(comment)}
        >
          <UserX className="h-4 w-4" aria-hidden="true" />
          Blokir
        </Button>
      ) : null}
    </div>
  );
}

/**
 * Chronological comments with exactly one reply level (TDD 4.4). Replies to a
 * reply are never rendered because the API rejects them with `422`.
 */
export function CommentThread({
  comments,
  onReply,
  onReport,
  onBlock,
  showStatus = false,
}: CommentThreadProps) {
  const tree = buildCommentTree(comments);

  return (
    <ul className="flex list-none flex-col gap-4">
      {tree.map(({ comment, replies }) => (
        <li key={comment.id} className="flex flex-col gap-2">
          <div className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-sm font-medium text-foreground">
                {comment.authorUsername}
              </span>
              {comment.authorKaryaLevel && (
                <span className="border-l border-border pl-2 text-xs font-medium text-primary">
                  Karya tingkat {comment.authorKaryaLevel}
                </span>
              )}
              <time
                dateTime={comment.createdAt}
                className="text-xs text-muted-foreground"
              >
                {formatRelativeId(comment.createdAt)}
              </time>
              {comment.editedAt ? (
                <span className="text-xs text-muted-foreground">
                  sudah disunting
                </span>
              ) : null}
              {showStatus && comment.status !== "APPROVED" ? (
                <Badge variant="outline">{postStatusLabel(comment.status)}</Badge>
              ) : null}
            </div>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
              {comment.body}
            </p>
            <CommentActions
              comment={comment}
              isReply={false}
              onReply={onReply}
              onReport={onReport}
              onBlock={onBlock}
            />
          </div>

          {replies.length > 0 ? (
            <ul className="ml-4 flex list-none flex-col gap-2 border-l border-border pl-3 sm:ml-6">
              {replies.map((reply) => (
                <li
                  key={reply.id}
                  className="flex flex-col gap-1 rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-medium text-foreground">
                      {reply.authorUsername}
                    </span>
                    {reply.authorKaryaLevel && (
                      <span className="border-l border-border pl-2 text-xs font-medium text-primary">
                        Karya tingkat {reply.authorKaryaLevel}
                      </span>
                    )}
                    <time
                      dateTime={reply.createdAt}
                      className="text-xs text-muted-foreground"
                    >
                      {formatRelativeId(reply.createdAt)}
                    </time>
                    {showStatus && reply.status !== "APPROVED" ? (
                      <Badge variant="outline">
                        {postStatusLabel(reply.status)}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
                    {reply.body}
                  </p>
                  <CommentActions
                    comment={reply}
                    isReply
                    onReport={onReport}
                    onBlock={onBlock}
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
