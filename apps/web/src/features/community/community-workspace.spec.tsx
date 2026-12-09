import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type { CommunityPost, CommunityStatus } from "./constants";
import { CommunityWorkspace } from "./community-workspace";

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

function makePost(partial: Partial<CommunityPost> = {}): CommunityPost {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    authorId: "author-1",
    authorUsername: "samaran",
    category: "JOURNEY",
    body: "Satu hari lagi yang berhasil kulewati.",
    status: "APPROVED",
    revision: 1,
    supportCount: 2,
    commentCount: 0,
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

beforeEach(() => {
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("CommunityWorkspace", () => {
  it("closes the composer when the write kill switch is off", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/community/status")) {
          return jsonResponse({ data: { ...OPEN_STATUS, writeEnabled: false } });
        }
        if (url.includes("/community/posts")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<CommunityWorkspace />);

    expect(await screen.findByText(/Fitur tulis sedang ditutup/i)).toBeTruthy();
    const textarea = screen.getByLabelText("Isi kiriman") as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);
    expect(
      (screen.getByRole("button", { name: /Kirim untuk ditinjau/i }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it("renders approved posts in the feed and hides empty state", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        if (url.includes("/community/posts")) {
          return jsonResponse({ data: [makePost()] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<CommunityWorkspace />);

    expect(await screen.findByText("Satu hari lagi yang berhasil kulewati.")).toBeTruthy();
    expect(screen.getByText("samaran")).toBeTruthy();
    expect(screen.getAllByText("Perjalanan").length).toBeGreaterThan(0);
  });

  it("creates a post with an Idempotency-Key and moves to Kiriman Saya", async () => {
    stubAuthenticatedUser();
    const postHeaders: string[] = [];
    const postBodies: unknown[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        if (url.includes("/community/posts/mine")) {
          return jsonResponse({ data: [makePost({ status: "PENDING", isOwner: true })] });
        }
        if (url.includes("/community/posts") && init?.method === "POST") {
          const headers = new Headers(init.headers);
          postHeaders.push(headers.get("Idempotency-Key") ?? "");
          postBodies.push(JSON.parse(String(init.body)));
          return jsonResponse({ data: makePost({ status: "PENDING", isOwner: true }) });
        }
        if (url.includes("/community/posts")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<CommunityWorkspace />);

    const textarea = await screen.findByLabelText("Isi kiriman");
    fireEvent.change(textarea, { target: { value: "Cerita baruku" } });
    fireEvent.click(screen.getByRole("button", { name: /Kirim untuk ditinjau/i }));

    await waitFor(() => expect(postBodies).toHaveLength(1));
    expect(postBodies[0]).toEqual({ category: "JOURNEY", body: "Cerita baruku" });
    expect(postHeaders[0]).toMatch(/^[0-9a-f-]{36}$/i);
    expect(
      (await screen.findAllByText(/menunggu tinjauan moderator/i)).length,
    ).toBeGreaterThan(0);
  });

  it("toggles support with PUT and reports a post with an Idempotency-Key", async () => {
    stubAuthenticatedUser();
    let supported = false;
    const calls: Array<{ method: string; url: string; body?: unknown; key: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        if (url.includes("/support") && method === "PUT") {
          supported = true;
          calls.push({ method, url, key: headers.get("Idempotency-Key") ?? "" });
          return jsonResponse({ data: { postId: makePost().id, supported: true, supportCount: 3 } });
        }
        if (url.includes("/community/reports")) {
          calls.push({
            method,
            url,
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({ data: { id: "report-1", status: "OPEN" } });
        }
        if (url.includes("/community/posts")) {
          return jsonResponse({
            data: [makePost({ supportedByMe: supported, supportCount: supported ? 3 : 2 })],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<CommunityWorkspace />);

    const card = await screen.findByRole("article");
    fireEvent.click(within(card).getByRole("button", { name: /^Dukung/ }));

    await waitFor(() =>
      expect(calls.some((call) => call.method === "PUT" && call.url.includes("/support"))).toBe(true),
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Aksi untuk kiriman samaran/i }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: /Laporkan kiriman/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^Kirim laporan$/i }));

    await waitFor(() =>
      expect(calls.some((call) => call.url.includes("/community/reports"))).toBe(true),
    );
    const report = calls.find((call) => call.url.includes("/community/reports"));
    expect(report?.body).toMatchObject({
      targetType: "POST",
      targetId: makePost().id,
      reasonCode: "PROMO_GAMBLING",
    });
    expect(report?.key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(await screen.findByText(/Laporan terkirim/i)).toBeTruthy();
  });

  it("joins a Recovery Circle and posts inside its thread with circleId", async () => {
    stubAuthenticatedUser();
    let joined = false;
    const calls: Array<{ method: string; url: string; body?: unknown }> = [];
    const circle = {
      id: "22222222-2222-4222-8222-222222222222",
      slug: "pemulihan",
      title: "Pemulihan",
      description: "Thread untuk proses pemulihan sehari-hari.",
      rules: "Saling mendukung, tanpa tautan atau kontak pribadi.",
      memberCount: 3,
      joined: false,
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        if (url.includes("/community/circles/") && url.includes("/join")) {
          joined = method === "POST";
          calls.push({ method, url });
          return jsonResponse({ data: { ...circle, joined, memberCount: joined ? 4 : 3 } });
        }
        if (url.includes("/community/circles")) {
          return jsonResponse({
            data: [{ ...circle, joined, memberCount: joined ? 4 : 3 }],
          });
        }
        if (url.includes("/community/posts") && method === "POST") {
          calls.push({ method, url, body: JSON.parse(String(init?.body)) });
          return jsonResponse({
            data: makePost({ status: "PENDING", isOwner: true }),
          });
        }
        if (url.includes("/community/posts/mine")) {
          return jsonResponse({ data: [] });
        }
        if (url.includes("/community/posts")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<CommunityWorkspace />);

    fireEvent.click(await screen.findByRole("tab", { name: "Lingkar" }));

    expect(await screen.findByText("Pemulihan")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Gabung lingkaran/i }));

    await waitFor(() =>
      expect(
        calls.some(
          (call) =>
            call.method === "POST" && call.url.includes("/community/circles/"),
        ),
      ).toBe(true),
    );

    fireEvent.click(await screen.findByRole("button", { name: /Buka thread/i }));

    const textarea = await screen.findByLabelText("Isi kiriman");
    fireEvent.change(textarea, { target: { value: "Cerita di lingkaran" } });
    fireEvent.click(screen.getByRole("button", { name: /Kirim untuk ditinjau/i }));

    await waitFor(() =>
      expect(calls.some((call) => call.method === "POST" && call.url.includes("/community/posts"))).toBe(true),
    );
    const created = calls.find(
      (call) => call.method === "POST" && call.url.includes("/community/posts"),
    );
    expect(created?.body).toEqual({
      category: "JOURNEY",
      body: "Cerita di lingkaran",
      circleId: circle.id,
    });
  });

  it("keeps the thread closed until the user joins the circle", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/community/status")) {
          return jsonResponse({ data: OPEN_STATUS });
        }
        if (url.includes("/community/circles")) {
          return jsonResponse({
            data: [
              {
                id: "22222222-2222-4222-8222-222222222222",
                slug: "keluarga",
                title: "Keluarga",
                description: "Thread untuk keluarga yang mendampingi.",
                rules: "Jaga privasi anggota lain.",
                memberCount: 1,
                joined: false,
              },
            ],
          });
        }
        if (url.includes("/community/posts")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<CommunityWorkspace />);

    fireEvent.click(await screen.findByRole("tab", { name: "Lingkar" }));
    expect(
      await screen.findByRole("button", { name: /Gabung lingkaran/i }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Buka thread/i }));
    expect(await screen.findByText(/Thread Keluarga/i)).toBeTruthy();
    expect(screen.queryByLabelText("Isi kiriman")).toBeNull();
    expect(
      screen.getByText(/dulu untuk ikut menulis di dalamnya/i),
    ).toBeTruthy();
  });
});
