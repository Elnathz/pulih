import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { SanctionPanel } from "./sanction-panel";
import type { SanctionItem } from "./constants";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const ACTIVE_SANCTION: SanctionItem = {
  id: "33333333-3333-4333-8333-333333333333",
  userId: "44444444-4444-4444-8444-444444444444",
  username: "samaran",
  action: "SUSPEND",
  reasonCode: "SPAM",
  issuedBy: "moderator-1",
  revokedBy: null,
  startsAt: "2026-12-01T00:00:00.000Z",
  endsAt: "2099-12-02T00:00:00.000Z",
  revokedAt: null,
  createdAt: "2026-12-01T00:00:00.000Z",
};

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("SanctionPanel", () => {
  it("issues a suspension with duration and an Idempotency-Key", async () => {
    const calls: Array<{ url: string; body?: unknown; key: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        if (url.includes("/moderation/sanctions") && method === "POST") {
          calls.push({
            url,
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({ data: ACTIVE_SANCTION }, 201);
        }
        return jsonResponse({ data: [] });
      }),
    );

    renderWithQueryClient(
      <SanctionPanel
        userId="moderator-1"
        initialTarget={{
          userId: ACTIVE_SANCTION.userId,
          username: ACTIVE_SANCTION.username,
        }}
      />,
    );

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Jenis sanksi/i), {
      target: { value: "SUSPEND" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Durasi \(jam\)/i), {
      target: { value: "48" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Terbitkan sanksi/i }),
    );

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].body).toMatchObject({
      userId: ACTIVE_SANCTION.userId,
      action: "SUSPEND",
      reasonCode: "POLICY_VIOLATION",
      durationHours: 48,
    });
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(
      await screen.findByText(/Sanksi diterbitkan dan tercatat di audit log/i),
    ).toBeTruthy();
  });

  it("rejects a suspend duration outside the API bounds without calling the API", async () => {
    let posted = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "POST") posted = true;
        return jsonResponse({ data: [] });
      }),
    );

    renderWithQueryClient(
      <SanctionPanel
        userId="moderator-1"
        initialTarget={{
          userId: ACTIVE_SANCTION.userId,
          username: ACTIVE_SANCTION.username,
        }}
      />,
    );

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Jenis sanksi/i), {
      target: { value: "SUSPEND" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Durasi \(jam\)/i), {
      target: { value: "0" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Terbitkan sanksi/i }),
    );

    expect(
      await within(dialog).findByText(/Durasi suspend harus bilangan bulat 1 sampai 720 jam/i),
    ).toBeTruthy();
    expect(posted).toBe(false);
  });

  it("revokes an active sanction", async () => {
    const calls: Array<{ url: string; body?: unknown; key: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        if (url.includes("/revoke") && method === "POST") {
          calls.push({
            url,
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({
            data: {
              ...ACTIVE_SANCTION,
              revokedBy: "moderator-1",
              revokedAt: "2026-12-01T06:00:00.000Z",
            },
          });
        }
        return jsonResponse({ data: [ACTIVE_SANCTION] });
      }),
    );

    renderWithQueryClient(<SanctionPanel userId="moderator-1" initialTarget={null} />);

    fireEvent.click(await screen.findByRole("button", { name: /Cabut sanksi/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Cabut sanksi/i }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].url).toContain(`/moderation/sanctions/${ACTIVE_SANCTION.id}/revoke`);
    expect(calls[0].body).toMatchObject({ reasonCode: "APPEAL_ACCEPTED" });
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(
      await screen.findByText(/Sanksi dicabut dan tercatat di audit log/i),
    ).toBeTruthy();
  });
});
