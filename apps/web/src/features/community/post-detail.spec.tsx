import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type {
  CommunityComment,
  CommunityPost,
  CommunityStatus,
} from "./constants";
import { PostDetail } from "./post-detail";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubAuthenticatedUser() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
}

const OPEN_STATUS: CommunityStatus = { writeEnabled: true, suspendedUntil: null };
const POST_ID = "11111111-1111-4111-8111-111111111111";

function makePost(partial: Partial<CommunityPost> = {}): CommunityPost {
  return {
    id: POST_ID,
    authorId: "author-1",
    authorUsername: "samaran",
    category: "JOURNEY",
    body: "Hari ini aku memilih menutup aplikasi itu.",
    status: "APPROVED",
    revision: 1,
    supportCount: 0,
    commentCount: 1,
    supportedByMe: false,
    bookmarkedByMe: false,
    isOwner: false,
    latestModerationReasonCode: null,
    editedAt: null,
    createdAt: "2026-12-01T04:00:00.000Z",
    updatedAt: "2026-12-01T04:00:00.000Z",
    ...partial,
  };
}

function makeComment(partial: Partial<CommunityComment>): CommunityComment {
  return {
    id: "c-root",
    postId: POST_ID,
    authorId: "author-2",
    authorUsername: "kawan",
    parentId: null,
    body: "Terima kasih sudah berbagi.",
    status: "APPROVED",
    isOwner: false,
    editedAt: null,
    createdAt: "2026-12-02T04:00:00.000Z",
    updatedAt: "2026-12-02T04:00:00.000Z",
    ...partial,
  };
}

beforeEach(() => {
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("PostDetail", () => {
  it("renders root comments with one nested reply level", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/comments")) {
          return jsonResponse({
            data: [
              makeComment({ id: "root" }),
              makeComment({ id: "reply", parentId: "root", body: "Semangat terus." }),
            ],
          });
        }
        if (url.includes("/community/posts/")) {
          return jsonResponse({ data: makePost() });
        }
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PostDetail postId={POST_ID} />);

    expect(await screen.findByText("Terima kasih sudah berbagi.")).toBeTruthy();
    expect(screen.getByText("Semangat terus.")).toBeTruthy();
  });

  it("sends a comment with parentId set when replying", async () => {
    stubAuthenticatedUser();
    const bodies: unknown[] = [];
    const keys: string[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/comments") && init?.method === "POST") {
          const headers = new Headers(init.headers);
          keys.push(headers.get("Idempotency-Key") ?? "");
          bodies.push(JSON.parse(String(init.body)));
          return jsonResponse({ data: makeComment({ id: "new", parentId: "root" }) });
        }
        if (url.includes("/comments")) {
          return jsonResponse({ data: [makeComment({ id: "root" })] });
        }
        if (url.includes("/community/posts/")) {
          return jsonResponse({ data: makePost() });
        }
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PostDetail postId={POST_ID} />);

    fireEvent.click(await screen.findByRole("button", { name: /^Balas$/i }));
    const textarea = screen.getByRole("textbox", { name: "Komentar" });
    fireEvent.change(textarea, { target: { value: "Aku juga merasakannya." } });
    fireEvent.click(screen.getByRole("button", { name: /^Kirim komentar$/i }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toEqual({ body: "Aku juga merasakannya.", parentId: "root" });
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/i);
    expect(
      await screen.findByText(/Komentar terkirim dan menunggu tinjauan/i),
    ).toBeTruthy();
  });

  it("hides the comment form for a post that is not approved", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/community/posts/")) {
          return jsonResponse({ data: makePost({ status: "PENDING", isOwner: true }) });
        }
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PostDetail postId={POST_ID} />);

    expect(
      await screen.findByText(/Komentar hanya terbuka pada kiriman yang sudah tayang/i),
    ).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Komentar" })).toBeNull();
  });
});