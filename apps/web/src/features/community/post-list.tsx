"use client";

import { MessageSquare } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import type { CommunityPost } from "./constants";
import { PostCard } from "./post-card";

interface PostListProps {
  posts: readonly CommunityPost[];
  busy: boolean;
  emptyTitle: string;
  emptyDescription: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  onToggleSupport: (post: CommunityPost) => void;
  onToggleBookmark: (post: CommunityPost) => void;
  onReport: (post: CommunityPost) => void;
  onBlock: (post: CommunityPost) => void;
  onEdit?: (post: CommunityPost) => void;
  onDelete?: (post: CommunityPost) => void;
}

/**
 * Approved-post list shared by the general Ruang Cerita feed and the Recovery
 * Circle threads (`D-037`), so both stay identical in behaviour and copy.
 */
export function PostList({
  posts,
  busy,
  emptyTitle,
  emptyDescription,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  onToggleSupport,
  onToggleBookmark,
  onReport,
  onBlock,
  onEdit,
  onDelete,
}: PostListProps) {
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex list-none flex-col gap-4">
        {posts.map((post) => (
          <li key={post.id} className="min-w-0">
            <PostCard
              post={post}
              busy={busy}
              onToggleSupport={onToggleSupport}
              onToggleBookmark={onToggleBookmark}
              onReport={onReport}
              onBlock={onBlock}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </li>
        ))}
      </ul>

      {hasNextPage ? (
        <div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
          >
            {isFetchingNextPage ? "Memuat..." : "Muat kiriman lain"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
