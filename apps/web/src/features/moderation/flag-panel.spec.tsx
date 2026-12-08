import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { FlagPanel } from "./flag-panel";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("FlagPanel", () => {
  it("turns the write kill switch off with a PUT and an Idempotency-Key", async () => {
    const calls: Array<{ method: string; body?: unknown; key: string }> = [];
    let enabled = true;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        if (method === "PUT") {
          const body = JSON.parse(String(init?.body)) as { enabled: boolean };
          calls.push({
            method,
            body,
            key: headers.get("Idempotency-Key") ?? "",
          });
          enabled = body.enabled;
          return jsonResponse({
            data: {
              key: "community_write_enabled",
              environment: "test",
              enabled,
              updatedAt: "2026-12-01T05:00:00.000Z",
            },
          });
        }
        return jsonResponse({
          data: {
            key: "community_write_enabled",
            environment: "test",
            enabled,
            updatedAt: "2026-12-01T04:00:00.000Z",
          },
        });
      }),
    );

    renderWithQueryClient(<FlagPanel userId="moderator-1" />);

    expect(await screen.findByText("Tulis dibuka")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Matikan fitur tulis/i }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Matikan fitur tulis/i }),
    );

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].method).toBe("PUT");
    expect(calls[0].body).toMatchObject({
      enabled: false,
      reasonCode: "NO_MODERATOR_AVAILABLE",
    });
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(
      await screen.findByText(/Fitur tulis dimatikan. Ruang Cerita sekarang baca-saja/i),
    ).toBeTruthy();
  });
});
