import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { makeAssignment } from "@/test/karya-fixture";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { AssignmentWorkspace } from "./assignment-workspace";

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

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T08:00:00.000Z"));
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("AssignmentWorkspace", () => {
  it.each(["ASSIGNED", "SUBMITTED"] as const)(
    "links to detail and discussion when the assignment is %s",
    async (status) => {
      stubAuthenticatedUser();
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL) => String(input).endsWith("/karya/earnings")
          ? jsonResponse({ data: { confirmedIncomeIdr: "0" } })
          : jsonResponse({ data: [makeAssignment({ status })] })),
      );

      renderWithQueryClient(<AssignmentWorkspace />);

      const detail = await screen.findByRole("link", { name: "Buka detail" });
      const discussion = screen.getByRole("link", { name: "Diskusi dengan mitra" });
      expect(detail.getAttribute("href")).toBe("/karya/saya/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
      expect(discussion.getAttribute("href")).toBe("/karya/saya/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/diskusi");
    },
  );

  it("lists the worker's assignments with status and reward", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/karya/earnings")) return jsonResponse({ data: { confirmedIncomeIdr: "350000" } });
        if (url.includes("/karya/assignments")) {
          return jsonResponse({ data: [makeAssignment()] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentWorkspace />);

    expect(await screen.findByText("Tulis ringkasan artikel")).toBeTruthy();
    expect(screen.getAllByText("Siap dikerjakan").length).toBeGreaterThan(0);
    expect(screen.getByText("Rp 20.000")).toBeTruthy();
    expect(await screen.findByText("Rp 350.000")).toBeTruthy();
    expect(screen.getByText("Mitra Uji")).toBeTruthy();
  });

  it("scopes the list to the worker view", async () => {
    stubAuthenticatedUser();
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.endsWith("/karya/earnings")) return jsonResponse({ data: { confirmedIncomeIdr: "0" } });
        if (url.includes("/karya/assignments")) {
          return jsonResponse({ data: [makeAssignment()] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentWorkspace />);
    await screen.findByText("Tulis ringkasan artikel");

    expect(urls.some((url) => url.includes("roleView=WORKER"))).toBe(true);
  });

  it("filters by status when a worker picks one", async () => {
    stubAuthenticatedUser();
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.endsWith("/karya/earnings")) return jsonResponse({ data: { confirmedIncomeIdr: "0" } });
        if (url.includes("/karya/assignments")) {
          return jsonResponse({ data: [makeAssignment()] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentWorkspace />);
    await screen.findByText("Tulis ringkasan artikel");

    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "PAID" },
    });

    await vi.waitFor(() => {
      expect(urls.some((url) => url.includes("status=PAID"))).toBe(true);
    });
  });

  it("shows the empty state when the worker has no assignment", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => String(input).endsWith("/karya/earnings")
        ? jsonResponse({ data: { confirmedIncomeIdr: "0" } })
        : jsonResponse({ data: [] })),
    );

    renderWithQueryClient(<AssignmentWorkspace />);

    expect(await screen.findByText("Belum ada tugas")).toBeTruthy();
  });

  it("surfaces a load error with retry", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "SERVICE_UNAVAILABLE",
              message: "Layanan sementara tidak tersedia.",
              requestId: "req-1",
            },
          },
          503,
        ),
      ),
    );

    renderWithQueryClient(<AssignmentWorkspace />);

    expect(await screen.findByText("Tugas gagal dimuat")).toBeTruthy();
  });

  it("switches to the Chat tab with active and history rooms scoped to the worker role", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/karya/earnings")) {
          return jsonResponse({ data: { confirmedIncomeIdr: "0" } });
        }
        if (url.includes("/karya/assignments")) {
          return jsonResponse({ data: [makeAssignment()] });
        }
        if (url.endsWith("/me")) {
          return jsonResponse({ data: { id: "worker-profile", username: "sari", roles: ["USER"] } });
        }
        if (url.endsWith("/conversations")) {
          return jsonResponse({
            data: [
              {
                id: "room-active",
                kind: "JOB",
                assignmentId: "task-active",
                contextTitle: "Karya: Sunting naskah edukasi",
                status: "OPEN",
                canWrite: true,
                unreadCount: 3,
                lastMessageAt: "2026-12-05T07:30:00.000Z",
                participants: [
                  { userId: "worker-profile", username: "sari", roleLabel: "Peserta" },
                  { userId: "partner-profile", username: "studio_aksara", roleLabel: "Mitra" },
                ],
              },
              {
                id: "room-done",
                kind: "JOB",
                assignmentId: "task-done",
                contextTitle: "Karya: Tugas selesai dibayar",
                status: "READ_ONLY",
                canWrite: false,
                unreadCount: 0,
                lastMessageAt: "2026-12-04T07:30:00.000Z",
                participants: [
                  { userId: "worker-profile", username: "sari", roleLabel: "Peserta" },
                  { userId: "partner-profile", username: "studio_aksara", roleLabel: "Mitra" },
                ],
              },
              {
                id: "room-as-partner",
                kind: "JOB",
                assignmentId: "task-partner-side",
                contextTitle: "Karya: Milik sisi mitra",
                status: "OPEN",
                canWrite: true,
                unreadCount: 1,
                lastMessageAt: "2026-12-05T07:00:00.000Z",
                participants: [
                  { userId: "worker-profile", username: "sari", roleLabel: "Mitra" },
                  { userId: "other-worker", username: "budi", roleLabel: "Peserta" },
                ],
              },
            ],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentWorkspace />);

    await screen.findByText("Tulis ringkasan artikel");
    fireEvent.click(screen.getByRole("tab", { name: "Chat" }));

    const activeLink = await screen.findByRole("link", { name: /Sunting naskah edukasi/i });
    expect(activeLink.getAttribute("href")).toBe("/karya/saya/task-active/diskusi");
    expect(activeLink.textContent).toContain("@studio_aksara");
    expect(activeLink.textContent).toContain("3 belum dibaca");
    expect(screen.queryByText("Milik sisi mitra")).toBeNull();
    expect(screen.queryByText("Tugas selesai dibayar")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Riwayat" }));
    const historyLink = await screen.findByRole("link", { name: /Tugas selesai dibayar/i });
    expect(historyLink.getAttribute("href")).toBe("/karya/saya/task-done/diskusi");
  });
});
