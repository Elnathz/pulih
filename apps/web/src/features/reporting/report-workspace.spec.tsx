import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { ReportWorkspace } from "./report-workspace";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

const CREATED = {
  id: "11111111-1111-4111-8111-111111111111",
  reporterType: "GUEST",
  trackingEnabled: true,
  category: "SITE_URL",
  platform: "Website",
  targetDisplay: "situs[.]judol[.]test",
  description: null,
  observedAt: "2026-12-09T00:00:00.000Z",
  status: "SUBMITTED",
  revision: 1,
  forwardingChannel: null,
  officialReference: null,
  safeSummary: "Kategori: SITE_URL\nTarget (teks non-klik): situs[.]judol[.]test",
  officialChannel: {
    code: "ADUAN_KONTEN",
    name: "Aduan Konten",
    url: "https://aduankonten.id/",
    guidance: "Laporkan konten.",
  },
  nonRewardNotice: "Tidak ada imbalan per laporan.",
  evidences: [],
  statusHistories: [],
  createdAt: "2026-12-09T02:00:00.000Z",
  updatedAt: "2026-12-09T02:00:00.000Z",
  guestTrackingToken: "token-dilihat-sekali",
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
  window.sessionStorage.clear();
});

describe("ReportWorkspace (guest)", () => {
  it("submits without an account and shows the one-time tracking token", async () => {
    // A guest has no user at all, so no Authorization header may be sent.
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      }),
    );
    let authorization: string | null = "unset";
    let body: Record<string, unknown> = {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input).endsWith("/reports")) {
          authorization = new Headers(init?.headers).get("Authorization");
          body = JSON.parse(String(init?.body)) as Record<string, unknown>;
          return jsonResponse({ data: CREATED }, 201);
        }
        return jsonResponse({ data: {} });
      }),
    );

    renderWithQueryClient(<ReportWorkspace />);

    fireEvent.change(screen.getByLabelText("Tempatnya"), {
      target: { value: "Website" },
    });
    fireEvent.change(screen.getByLabelText("Yang dilaporkan"), {
      target: { value: "https://situs-judol.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));

    await screen.findByText("token-dilihat-sekali");
    expect(authorization).toBeNull();
    expect(body.enableTracking).toBe(true);
    expect(body.category).toBe("SITE_URL");
  });

  it("renders the official channel as a separate link, not inside safeSummary", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith("/reports")) {
          return jsonResponse({ data: CREATED }, 201);
        }
        return jsonResponse({ data: {} });
      }),
    );

    renderWithQueryClient(<ReportWorkspace />);

    fireEvent.change(screen.getByLabelText("Tempatnya"), {
      target: { value: "Website" },
    });
    fireEvent.change(screen.getByLabelText("Yang dilaporkan"), {
      target: { value: "https://situs-judol.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));

    const channel = await screen.findByRole("link", { name: /Aduan Konten/ });
    expect(channel.getAttribute("href")).toBe("https://aduankonten.id/");

    // The defanged summary never becomes a clickable target.
    const summary = screen.getByTestId("safe-summary");
    expect(summary.querySelectorAll("a")).toHaveLength(0);
    expect(summary.textContent ?? "").not.toMatch(/https?:\/\//i);
  });

  it("invites a guest to sign in for evidence instead of calling the upload endpoint", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      }),
    );
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes("/reports/upload-sign")) {
        throw new Error("guest must never sign an upload");
      }
      return jsonResponse({ data: {} });
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<ReportWorkspace />);

    expect(
      await screen.findByText(/Masuk dulu untuk melampirkan bukti/),
    ).toBeTruthy();
    expect(
      fetchMock.mock.calls.filter((call) =>
        String(call[0]).includes("/reports/upload-sign"),
      ),
    ).toHaveLength(0);
  });

  it("tells the user how long to wait when the API sends Retry-After", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith("/reports")) {
          return jsonResponse(
            {
              error: {
                code: "RATE_LIMITED",
                message: "Terlalu banyak percobaan.",
                requestId: "req-429",
              },
            },
            429,
            { "Retry-After": "30" },
          );
        }
        return jsonResponse({ data: {} });
      }),
    );

    renderWithQueryClient(<ReportWorkspace />);

    fireEvent.change(screen.getByLabelText("Tempatnya"), {
      target: { value: "Website" },
    });
    fireEvent.change(screen.getByLabelText("Yang dilaporkan"), {
      target: { value: "https://situs-judol.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));

    expect(await screen.findByText(/30 detik/)).toBeTruthy();
  });

  it("blocks an empty submit with a field message instead of calling the API", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: {} }),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<ReportWorkspace />);

    fireEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));

    expect(await screen.findByText("Tuliskan yang ingin dilaporkan.")).toBeTruthy();
    expect(
      fetchMock.mock.calls.filter((call) =>
        String(call[0]).endsWith("/reports"),
      ),
    ).toHaveLength(0);
  });

  it("offers a copy-summary button and status lookup link on the receipt", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ data: CREATED }, 201)),
    );

    renderWithQueryClient(<ReportWorkspace />);

    expect(
      screen.getByRole("link", { name: /Cek status laporan/i }).getAttribute("href"),
    ).toBe("/lapor/status");

    fireEvent.change(screen.getByLabelText("Tempatnya"), {
      target: { value: "Website" },
    });
    fireEvent.change(screen.getByLabelText("Yang dilaporkan"), {
      target: { value: "https://situs-judol.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));

    expect(
      await screen.findByRole("button", { name: /Salin ringkasan/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Cek status laporan/i }).getAttribute("href"),
    ).toBe("/lapor/status");
    expect(
      screen
        .getByRole("link", { name: /Aduan Konten/i })
        .querySelector("svg"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Buat laporan lagi/i }));
    expect(await screen.findByRole("button", { name: "Kirim laporan" })).toBeTruthy();
    expect((screen.getByLabelText("Tempatnya") as HTMLInputElement).value).toBe("");
  });

  it("offers a Lihat laporan saya link on the receipt for a signed-in user", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            data: {
              ...CREATED,
              reporterType: "USER",
              guestTrackingToken: null,
            },
          },
          201,
        ),
      ),
    );

    renderWithQueryClient(<ReportWorkspace />);

    fireEvent.change(screen.getByLabelText("Tempatnya"), {
      target: { value: "Website" },
    });
    fireEvent.change(screen.getByLabelText("Yang dilaporkan"), {
      target: { value: "https://situs-judol.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim laporan" }));

    const myReportsLink = await screen.findByRole("link", {
      name: /Lihat laporan saya/i,
    });
    expect(myReportsLink.getAttribute("href")).toBe("/laporan-saya");
    expect(
      screen.getByRole("button", { name: /Buat laporan lagi/i }),
    ).toBeTruthy();
  });
});
