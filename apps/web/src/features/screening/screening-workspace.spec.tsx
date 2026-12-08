import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { REFLECTION_QUESTIONS, summarizeReflection } from "./constants";
import { ScreeningWorkspace } from "./screening-workspace";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  cleanup();
});

describe("summarizeReflection", () => {
  it("produces qualitative themes without numeric scores and counts skipped questions accurately", () => {
    const result = summarizeReflection({
      urge_pattern: "frequent",
      financial_pressure: "none",
    });

    expect(result.answeredCount).toBe(2);
    expect(result.skippedCount).toBe(REFLECTION_QUESTIONS.length - 2);
    expect(result.urgentSupportRecommended).toBe(true);
    expect(result.themes).toHaveLength(2);
  });
});

describe("ScreeningWorkspace privacy and Stage A (REFLECTION_ONLY) behavior", () => {
  it("loads /screening/instruments/current once and sends zero network or storage writes during the full anonymous flow", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (method === "GET" && url.endsWith("/screening/instruments/current")) {
        return jsonResponse({ data: { mode: "REFLECTION_ONLY" } }, 200);
      }
      throw new Error(`Unexpected network call: ${method} ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const setLocalItem = vi.fn();
    const setSessionItem = vi.fn();
    vi.stubGlobal("localStorage", {
      getItem: vi.fn(() => null),
      setItem: setLocalItem,
      removeItem: vi.fn(),
      clear: vi.fn(),
      key: vi.fn(() => null),
      length: 0,
    });
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn(() => null),
      setItem: setSessionItem,
      removeItem: vi.fn(),
      clear: vi.fn(),
      key: vi.fn(() => null),
      length: 0,
    });

    renderWithQueryClient(<ScreeningWorkspace />);

    expect(
      await screen.findByText("Refleksi tanpa skor"),
    ).toBeTruthy();
    expect(
      screen.getByText(/belum dibuka karena instrumen berizin/i),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Mulai refleksi anonim/i }),
    );

    // Step 1: pick a high-pressure option to verify supportive referral emphasis later.
    expect(screen.getByText("Pertanyaan 1 dari 6")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Sering muncul hampir setiap hari/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^Lanjut$/i }));

    // Step 2: test skip -> then go back and answer -> then skip remaining steps cleanly.
    expect(screen.getByText("Pertanyaan 2 dari 6")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Lewati pertanyaan ini/i }),
    );
    expect(screen.getByText("Pertanyaan 3 dari 6")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^Kembali$/i }));
    expect(screen.getByText("Pertanyaan 2 dari 6")).toBeTruthy();

    for (let step = 2; step <= REFLECTION_QUESTIONS.length; step += 1) {
      fireEvent.click(
        screen.getByRole("button", { name: /Lewati pertanyaan ini/i }),
      );
    }

    expect(
      await screen.findByText("Poin yang kamu catat secara lokal"),
    ).toBeTruthy();
    expect(screen.getByText(/1 pertanyaan diisi, 5 dilewati/i)).toBeTruthy();
    expect(screen.getByText("Tanpa skor klinis")).toBeTruthy();
    expect(screen.getByText("Prioritas dukungan")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Buka Jeda Sejenak/i }),
    ).toBeTruthy();

    // Critical T09 invariant: only the initial GET /screening/instruments/current ran, zero answer uploads or storage writes.
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    expect(setLocalItem).not.toHaveBeenCalled();
    expect(setSessionItem).not.toHaveBeenCalled();

    // Clear from memory -> returns cleanly to intro without stale selections.
    fireEvent.click(
      screen.getByRole("button", { name: /Hapus dari memori & ulangi/i }),
    );
    expect(
      screen.getByRole("button", { name: /Mulai refleksi anonim/i }),
    ).toBeTruthy();
  });

  it("activates local offline fallback seamlessly when /screening/instruments/current fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ error: { code: "DOWN", message: "down", requestId: "r1" } }, 503)),
    );

    renderWithQueryClient(<ScreeningWorkspace />);

    expect(
      await screen.findByText("Layanan sedang memakai mode refleksi luring"),
    ).toBeTruthy();
    expect(screen.getByText("Mode luring lokal aktif")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Mulai refleksi anonim/i }),
    );
    expect(screen.getByText("Pertanyaan 1 dari 6")).toBeTruthy();
  });
});
