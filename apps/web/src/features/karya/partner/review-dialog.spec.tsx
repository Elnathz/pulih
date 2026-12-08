import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { makeAssignment } from "@/test/karya-fixture";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { ReviewDialog } from "./review-dialog";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

const SUBMITTED = makeAssignment({
  status: "SUBMITTED",
  submissions: [
    {
      id: "sub-1",
      version: 1,
      textBody: "hasil pertama",
      submittedAt: "2026-12-04T00:00:00.000Z",
      files: [],
      review: null,
    },
  ],
});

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

describe("ReviewDialog", () => {
  it("requires a reason of at least five characters for a revise", async () => {
    stubAuthenticatedUser();
    const bodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/karya/submissions/sub-1/review")) {
          bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
          return jsonResponse({ data: SUBMITTED }, 201);
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(
      <ReviewDialog assignment={SUBMITTED} userId="u1" onReviewed={() => {}} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Tinjau hasil/i }));
    fireEvent.click(screen.getByLabelText(/Minta revisi/i));
    fireEvent.change(screen.getByLabelText("Alasan"), {
      target: { value: "no" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kirim tinjauan/i }));

    expect(await screen.findByText(/Tulis alasan minimal 5 karakter/i)).toBeTruthy();
    expect(bodies).toHaveLength(0);
  });

  it("approves without requiring a reason", async () => {
    stubAuthenticatedUser();
    const bodies: Array<Record<string, unknown>> = [];
    let reviewed = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/karya/submissions/sub-1/review")) {
          bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
          return jsonResponse({ data: SUBMITTED }, 201);
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(
      <ReviewDialog
        assignment={SUBMITTED}
        userId="u1"
        onReviewed={() => {
          reviewed = true;
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Tinjau hasil/i }));
    fireEvent.click(screen.getByRole("button", { name: /Kirim tinjauan/i }));

    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(bodies[0]).toMatchObject({ decision: "APPROVE" });
    await waitFor(() => expect(reviewed).toBe(true));
  });

  it("disables the revise option once the revision budget is spent", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal("fetch", vi.fn());

    const spent = makeAssignment({
      ...SUBMITTED,
      revisionsUsed: 2,
      revisionLimitSnapshot: 2,
    });

    renderWithQueryClient(
      <ReviewDialog assignment={spent} userId="u1" onReviewed={() => {}} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Tinjau hasil/i }));

    const revise = screen.getByLabelText(/Minta revisi/i) as HTMLInputElement;
    expect(revise.disabled).toBe(true);
    expect(screen.getAllByText(/Jatah revisi habis/i).length).toBeGreaterThan(0);
  });
});
