import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { QueuePanel } from "./queue-panel";
import type { ModerationQueueItem } from "./constants";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const PENDING_POST: ModerationQueueItem = {
  scope: "POST",
  id: "22222222-2222-4222-8222-222222222222",
  status: "PENDING",
  createdAt: "2026-12-01T04:00:00.000Z",
  updatedAt: "2026-12-01T04:00:00.000Z",
  postId:
    "22222222-2222-4222-8222-222222222222" as unknown as ModerationQueueItem["postId"],
  category: "JOURNEY",
  body: "Butuh konteks tambahan sebelum tayang.",
  revision: 1,
  authorId: "author-1" as unknown as ModerationQueueItem["authorId"],
  authorUsername: "samaran",
};

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("QueuePanel", () => {
  it("renders a pending post and approves it with an Idempotency-Key", async () => {
    const calls: Array<{
      method: string;
      url: string;
      body?: unknown;
      key: string;
    }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        if (url.includes("/moderation/queue")) {
          return jsonResponse({ data: [PENDING_POST] });
        }
        if (url.includes("/decision")) {
          calls.push({
            method,
            url,
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({
            data: {
              actionId: "a1",
              targetType: "POST",
              targetId: PENDING_POST.id,
              decision: "APPROVE",
              previousStatus: "PENDING",
              newStatus: "APPROVED",
              reasonCode: "APPROVED_SAFE",
              resolvedReportsCount: 0,
              createdAt: "2026-12-01T05:00:00.000Z",
            },
          });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(
      <QueuePanel userId="moderator-1" onSanctionUser={() => {}} />,
    );

    expect(
      await screen.findByText("Butuh konteks tambahan sebelum tayang."),
    ).toBeTruthy();
    expect(screen.getByText("samaran")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Tinjau konten/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Simpan keputusan/i }),
    );

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].method).toBe("POST");
    expect(calls[0].url).toContain(`/moderation/cases/${PENDING_POST.id}/decision`);
    expect(calls[0].body).toMatchObject({
      targetType: "POST",
      decision: "APPROVE",
      reasonCode: "APPROVED_SAFE",
    });
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(
      await screen.findByText(/Keputusan tersimpan dan tercatat di audit log/i),
    ).toBeTruthy();
  });

  it("shows the empty state when nothing is pending", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ data: [] })),
    );

    renderWithQueryClient(
      <QueuePanel userId="moderator-1" onSanctionUser={() => {}} />,
    );

    expect(await screen.findByText("Antrean kosong")).toBeTruthy();
  });
});
