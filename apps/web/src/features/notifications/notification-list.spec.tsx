import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { NotificationList } from "./notification-list";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const UNREAD = {
  id: "11111111-1111-4111-8111-111111111111",
  type: "KARYA_SUBMISSION_REVIEWED",
  entityType: "assignment",
  entityId: "22222222-2222-4222-8222-222222222222",
  title: "Hasil tinjauan tugas Karya",
  body: "Mitra telah meninjau hasil tugas Karyamu. Silakan periksa.",
  actionHref: "/karya/saya/22222222-2222-4222-8222-222222222222",
  readAt: null,
  createdAt: "2026-12-09T02:00:00.000Z",
};

const READ = {
  ...UNREAD,
  id: "33333333-3333-4333-8333-333333333333",
  type: "REPORT_STATUS_UPDATED",
  entityType: "gambling_report",
  entityId: null,
  title: "Status laporan diperbarui",
  body: "Ada pembaruan status pada laporan yang pernah kamu kirimkan.",
  actionHref: "/laporan-saya",
  readAt: "2026-12-09T03:00:00.000Z",
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setSupabaseDouble(null);
});

describe("NotificationList", () => {
  it("renders neutral rows, unread count, and internal links only", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          data: [UNREAD, READ],
          meta: { unreadCount: 1, hasMore: false },
        }),
      ),
    );

    renderWithQueryClient(<NotificationList />);

    expect(
      await screen.findByText("Hasil tinjauan tugas Karya"),
    ).toBeTruthy();
    expect(screen.getByText("Status laporan diperbarui")).toBeTruthy();
    expect(screen.getByText("1 belum dibaca")).toBeTruthy();

    // The unread row can be marked read, the already-read one cannot.
    expect(screen.getAllByRole("button", { name: "Tandai dibaca" })).toHaveLength(
      1,
    );

    const links = screen.getAllByRole("link", { name: "Buka" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/karya/saya/22222222-2222-4222-8222-222222222222",
      "/laporan-saya",
    ]);
  });

  it("marks a single notification as read through POST /notifications/:id/read", async () => {
    const requests: { url: string; method: string }[] = [];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        requests.push({ url, method: init?.method ?? "GET" });
        if (url.endsWith("/read")) {
          return jsonResponse({
            data: { ...UNREAD, readAt: "2026-12-09T04:00:00.000Z" },
          });
        }
        return jsonResponse({
          data: [UNREAD],
          meta: { unreadCount: 1, hasMore: false },
        });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<NotificationList />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Tandai dibaca" }),
    );

    await waitFor(() => {
      expect(requests).toContainEqual({
        url: expect.stringContaining(`/notifications/${UNREAD.id}/read`),
        method: "POST",
      });
    });
  });

  it("refetches the unread bucket after marking one read", async () => {
    // Regression: invalidating only `queryKeys.notifications(userId)` (bucket
    // "all") left the "unread" list stale, so a row kept showing "Belum dibaca"
    // even though the server had already marked it read.
    let markedRead = false;
    const unreadRequests: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/read")) {
        markedRead = true;
        return jsonResponse({
          data: { ...UNREAD, readAt: "2026-12-09T04:00:00.000Z" },
        });
      }
      if (url.includes("unreadOnly=true")) unreadRequests.push(url);
      return jsonResponse({
        data: markedRead ? [] : [UNREAD],
        meta: { unreadCount: markedRead ? 0 : 1, hasMore: false },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<NotificationList />);

    fireEvent.click(await screen.findByRole("button", { name: "Hanya belum dibaca" }));
    expect(
      await screen.findByText("Hasil tinjauan tugas Karya"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tandai dibaca" }));

    // The unread list is fetched again and the now-read row leaves the view.
    expect(await screen.findByText("Tidak ada notifikasi baru")).toBeTruthy();
    expect(unreadRequests.length).toBeGreaterThanOrEqual(2);
  });

  it("marks everything read and reports how many rows changed", async () => {
    const methods: string[] = [];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/notifications/read-all")) {
          methods.push(init?.method ?? "GET");
          return jsonResponse({
            data: { markedCount: 2, markedAt: "2026-12-09T04:00:00.000Z" },
          });
        }
        return jsonResponse({
          data: [UNREAD, READ],
          meta: { unreadCount: 2, hasMore: false },
        });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<NotificationList />);

    // The toolbar renders before the query resolves, and the button is disabled
    // while `unreadCount` is still 0, so wait for the rows first.
    await screen.findByText("Hasil tinjauan tugas Karya");
    fireEvent.click(screen.getByRole("button", { name: /Tandai semua dibaca/ }));

    expect(
      await screen.findByText("2 notifikasi ditandai sudah dibaca."),
    ).toBeTruthy();
    expect(methods).toEqual(["POST"]);
  });

  it("shows a calm empty state and points at Tugas Saya", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ data: [], meta: { unreadCount: 0, hasMore: false } }),
      ),
    );

    renderWithQueryClient(<NotificationList />);

    expect(await screen.findByText("Belum ada notifikasi")).toBeTruthy();
    const link = screen.getByRole("link", { name: "Buka Tugas Saya" });
    expect(link.getAttribute("href")).toBe("/karya/saya");
  });

  it("refuses to render an actionHref that leaves the app", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          data: [
            { ...UNREAD, actionHref: "//evil.example/klaim" },
            { ...READ, actionHref: "/\\evil.example/klaim" },
          ],
          meta: { unreadCount: 1, hasMore: false },
        }),
      ),
    );

    renderWithQueryClient(<NotificationList />);

    expect(
      await screen.findByText("Hasil tinjauan tugas Karya"),
    ).toBeTruthy();
    expect(screen.queryAllByRole("link", { name: "Buka" })).toHaveLength(0);
  });

  it("sends unreadOnly=true and follows meta.nextCursor for the next page", async () => {
    const urls: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      urls.push(url);
      if (url.includes("cursor=page-2")) {
        return jsonResponse({
          data: [{ ...READ, id: "44444444-4444-4444-8444-444444444444" }],
          meta: { unreadCount: 1, hasMore: false },
        });
      }
      return jsonResponse({
        data: [UNREAD],
        meta: { unreadCount: 1, hasMore: true, nextCursor: "page-2" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<NotificationList />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Hanya belum dibaca" }),
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Muat notifikasi lain" }),
    );

    expect(
      await screen.findByText("Status laporan diperbarui"),
    ).toBeTruthy();

    const filtered = urls.filter((url) => url.includes("unreadOnly=true"));
    expect(filtered.length).toBeGreaterThanOrEqual(2);
    // `limit` stays inside the API's 1..50 window and the cursor is forwarded.
    expect(filtered[0]).toContain("limit=20");
    expect(filtered.some((url) => url.includes("cursor=page-2"))).toBe(true);
  });

  it("does not call the API before a session exists", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      }),
    );
    const fetchMock = vi.fn(async () => jsonResponse({ data: [] }));
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<NotificationList />);

    await waitFor(() => {
      expect(screen.getByText("Sesi akun belum aktif")).toBeTruthy();
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
