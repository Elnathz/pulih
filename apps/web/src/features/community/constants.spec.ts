import { describe, expect, it } from "vitest";
import {
  buildCommentTree,
  formatRelativeId,
  moderationReasonLabel,
  writeBlockReason,
  type CommunityComment,
  type CommunityStatus,
} from "./constants";

function comment(partial: Partial<CommunityComment>): CommunityComment {
  return {
    id: "c1",
    postId: "p1",
    authorId: "u1",
    authorUsername: "samaran",
    parentId: null,
    body: "isi",
    status: "APPROVED",
    isOwner: false,
    editedAt: null,
    createdAt: "2026-12-04T04:00:00.000Z",
    updatedAt: "2026-12-04T04:00:00.000Z",
    ...partial,
  };
}

describe("buildCommentTree", () => {
  it("nests one reply level under its parent and keeps order", () => {
    const tree = buildCommentTree([
      comment({ id: "root", createdAt: "2026-12-04T04:00:00.000Z" }),
      comment({
        id: "reply",
        parentId: "root",
        createdAt: "2026-12-04T04:05:00.000Z",
      }),
    ]);

    expect(tree).toHaveLength(1);
    expect(tree[0].comment.id).toBe("root");
    expect(tree[0].replies.map((reply) => reply.id)).toEqual(["reply"]);
  });

  it("keeps a reply whose parent is outside the loaded page as a root", () => {
    const tree = buildCommentTree([
      comment({ id: "orphan", parentId: "not-loaded" }),
    ]);

    expect(tree).toHaveLength(1);
    expect(tree[0].comment.id).toBe("orphan");
    expect(tree[0].replies).toHaveLength(0);
  });
});

describe("writeBlockReason", () => {
  const open: CommunityStatus = { writeEnabled: true, suspendedUntil: null };

  it("returns null when writing is open", () => {
    expect(writeBlockReason(open)).toBeNull();
  });

  it("explains the read-only kill switch", () => {
    expect(writeBlockReason({ ...open, writeEnabled: false })).toMatch(
      /baca-saja/i,
    );
  });

  it("explains an active suspension and ignores an expired one", () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();
    expect(writeBlockReason({ ...open, suspendedUntil: future })).toMatch(
      /dibatasi/i,
    );
    expect(writeBlockReason({ ...open, suspendedUntil: past })).toBeNull();
  });
});

describe("formatRelativeId", () => {
  const now = new Date("2026-12-04T12:00:00.000Z").getTime();

  it("uses relative labels inside a week", () => {
    expect(formatRelativeId("2026-12-04T11:59:30.000Z", now)).toBe("baru saja");
    expect(formatRelativeId("2026-12-04T11:30:00.000Z", now)).toBe(
      "30 menit lalu",
    );
    expect(formatRelativeId("2026-12-04T08:00:00.000Z", now)).toBe("4 jam lalu");
    expect(formatRelativeId("2026-12-02T12:00:00.000Z", now)).toBe(
      "2 hari lalu",
    );
  });

  it("falls back to an absolute date beyond a week", () => {
    expect(formatRelativeId("2026-11-01T05:00:00.000Z", now)).toMatch(/2026/);
  });
});

describe("moderationReasonLabel", () => {
  it("maps known codes and passes through unknown ones", () => {
    expect(moderationReasonLabel("PROMO_GAMBLING")).toMatch(/judi/i);
    expect(moderationReasonLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW");
    expect(moderationReasonLabel(null)).toBeNull();
  });
});
