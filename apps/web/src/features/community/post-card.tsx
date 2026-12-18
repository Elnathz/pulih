"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
  UserX,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  categoryLabel,
  formatRelativeId,
  moderationReasonLabel,
  postStatusDescription,
  postStatusLabel,
  type CommunityPost,
} from "./constants";

interface PostCardProps {
  post: CommunityPost;
  /** Hide the status banner in the public feed; only "Kiriman Saya" shows it. */
  showStatus?: boolean;
  /** Drafts, rejections, and removals cannot be supported or bookmarked. */
  interactive?: boolean;
  onToggleSupport?: (post: CommunityPost) => void;
  onToggleBookmark?: (post: CommunityPost) => void;
  onReport?: (post: CommunityPost) => void;
  onBlock?: (post: CommunityPost) => void;
  onEdit?: (post: CommunityPost) => void;
  onDelete?: (post: CommunityPost) => void;
  busy?: boolean;
}

function statusBadgeVariant(status: CommunityPost["status"]) {
  switch (status) {
    case "APPROVED":
      return "secondary" as const;
    case "PENDING":
      return "outline" as const;
    case "REJECTED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

/**
 * One feed entry: plain text only, never linkified and never rendered as HTML
 * (TDD 4.4 feed rules). The author menu holds report, block, edit, and delete.
 */
export function PostCard({
  post,
  showStatus = false,
  interactive = true,
  onToggleSupport,
  onToggleBookmark,
  onReport,
  onBlock,
  onEdit,
  onDelete,
  busy = false,
}: PostCardProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const menuButtonRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const reasonLabel = moderationReasonLabel(post.latestModerationReasonCode);
  const canInteract = interactive && post.status === "APPROVED";

  // The menu only renders when at least one item would be actionable, so a card
  // never opens an empty popover (own post in the feed, REMOVED in "Kiriman Saya").
  const canEdit = Boolean(onEdit) && post.isOwner && post.status !== "REMOVED";
  const canDelete = Boolean(onDelete) && post.isOwner && post.status !== "REMOVED";
  const canReport = Boolean(onReport) && !post.isOwner && post.status === "APPROVED";
  const canBlock = Boolean(onBlock) && !post.isOwner;
  const hasMenu = canEdit || canDelete || canReport || canBlock;

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-medium text-foreground">
          {post.authorUsername}
        </span>
        {post.authorKaryaLevel && (
          <span className="border-l border-border pl-2 text-xs font-medium text-primary">
            Karya tingkat {post.authorKaryaLevel}
          </span>
        )}
        <Badge variant="outline">{categoryLabel(post.category)}</Badge>
        {post.circle ? (
          <Badge variant="secondary">Lingkar {post.circle.title}</Badge>
        ) : null}
        <time
          dateTime={post.createdAt}
          className="text-xs text-muted-foreground"
        >
          {formatRelativeId(post.createdAt)}
        </time>
        {post.editedAt ? (
          <span className="text-xs text-muted-foreground">
            sudah disunting
          </span>
        ) : null}

        {hasMenu ? (
          <div className="relative ml-auto" ref={menuRef}>
            <Button
              ref={menuButtonRef}
              type="button"
              variant="ghost"
              size="icon"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`Aksi untuk kiriman ${post.authorUsername}`}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            </Button>
            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-full z-20 mt-1 flex w-56 flex-col rounded-md border border-border bg-popover p-1 shadow-sm"
              >
                {canEdit ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 items-center gap-2 rounded-sm px-3 text-left text-sm text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit?.(post);
                    }}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Sunting kiriman
                  </button>
                ) : null}
                {canDelete ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 items-center gap-2 rounded-sm px-3 text-left text-sm text-destructive hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete?.(post);
                    }}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Hapus kiriman
                  </button>
                ) : null}
                {canReport ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 items-center gap-2 rounded-sm px-3 text-left text-sm text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    onClick={() => {
                      setMenuOpen(false);
                      onReport?.(post);
                    }}
                  >
                    <Flag className="h-4 w-4" aria-hidden="true" />
                    Laporkan kiriman
                  </button>
                ) : null}
                {canBlock ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 items-center gap-2 rounded-sm px-3 text-left text-sm text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    onClick={() => {
                      setMenuOpen(false);
                      onBlock?.(post);
                    }}
                  >
                    <UserX className="h-4 w-4" aria-hidden="true" />
                    Blokir {post.authorUsername}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {showStatus ? (
        <div
          className="flex flex-col gap-1 rounded-md border border-border bg-muted px-3 py-2"
          role="status"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusBadgeVariant(post.status)}>
              {postStatusLabel(post.status)}
            </Badge>
            {reasonLabel ? (
              <span className="text-xs text-foreground">{reasonLabel}</span>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            {postStatusDescription(post.status)}
          </p>
        </div>
      ) : null}

      <p className="whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
        {post.body}
      </p>

      <div className="flex flex-wrap items-center gap-1 border-t border-border pt-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 gap-1.5 px-2"
          aria-pressed={post.supportedByMe}
          disabled={!canInteract || busy}
          onClick={() => onToggleSupport?.(post)}
        >
          <Heart
            className="h-4 w-4"
            aria-hidden="true"
            fill={post.supportedByMe ? "currentColor" : "none"}
          />
          <span>{post.supportedByMe ? "Didukung" : "Dukung"}</span>
          <span className="tabular-nums-idr text-muted-foreground">
            {post.supportCount}
          </span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 gap-1.5 px-2"
          aria-pressed={post.bookmarkedByMe}
          disabled={!canInteract || busy}
          onClick={() => onToggleBookmark?.(post)}
        >
          <Bookmark
            className="h-4 w-4"
            aria-hidden="true"
            fill={post.bookmarkedByMe ? "currentColor" : "none"}
          />
          <span>{post.bookmarkedByMe ? "Disimpan" : "Simpan"}</span>
        </Button>

        {canInteract ? (
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="min-h-11 gap-1.5 px-2"
          >
            <Link href={`/cerita/${post.id}`}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Komentar</span>
              <span className="tabular-nums-idr text-muted-foreground">
                {post.commentCount}
              </span>
            </Link>
          </Button>
        ) : (
          <span className="flex min-h-11 items-center gap-1.5 px-2 text-xs text-muted-foreground">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {post.commentCount} komentar
          </span>
        )}
      </div>
    </article>
  );
}
