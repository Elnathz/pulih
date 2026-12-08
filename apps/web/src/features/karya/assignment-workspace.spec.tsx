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
  it("lists the worker's assignments with status and reward", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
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
      vi.fn(async () => jsonResponse({ data: [] })),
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
});
