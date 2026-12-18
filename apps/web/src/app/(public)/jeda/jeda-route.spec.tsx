import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import JedaPage from "./page";
import { isProtectedPath } from "@/middleware";
import { renderWithQueryClient } from "@/test/render";

afterEach(() => {
  cleanup();
});

describe("/jeda public route", () => {
  it("stays publicly accessible outside protected middleware prefixes", () => {
    expect(isProtectedPath("/jeda")).toBe(false);
  });

  it("renders a primary h1 and immediate official help links", () => {
    renderWithQueryClient(<JedaPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Jeda dulu" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Buka Rujukan Resmi" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Cari bantuan" }).getAttribute("href"),
    ).toBe("/bantuan");
  });

  it("offers breathing before questions and lets the reader pause, resume, or continue", () => {
    renderWithQueryClient(<JedaPage />);

    const breathing = screen.getByRole("region", { name: "Atur napas dulu" });
    expect(screen.queryByRole("list", { name: "Pilihan pemicu Jeda" })).toBeNull();
    fireEvent.click(within(breathing).getByRole("button", { name: "Mulai latihan" }));
    expect(within(breathing).getByRole("status").textContent).toBe("Tarik napas");
    fireEvent.click(within(breathing).getByRole("button", { name: "Jeda latihan" }));
    expect(within(breathing).getByRole("status").textContent).toBe("Latihan dijeda");
    fireEvent.click(within(breathing).getByRole("button", { name: "Lanjutkan latihan" }));
    expect(within(breathing).getByRole("status").textContent).toBe("Tarik napas");
    fireEvent.click(within(breathing).getByRole("button", { name: "Lanjut ke pemicu" }));
    expect(screen.queryByRole("region", { name: "Atur napas dulu" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Apa yang memicu doronganmu?" }));
  });

  it("keeps the one-minute timer in sync through exhaling, pausing, finishing, and replaying", () => {
    vi.useFakeTimers({ toFake: ["performance", "setInterval", "clearInterval"] });
    try {
      renderWithQueryClient(<JedaPage />);
      const breathing = within(screen.getByRole("region", { name: "Atur napas dulu" }));
      const timer = breathing.getByRole("timer", { name: "Sisa waktu latihan" });
      const status = breathing.getByRole("status");
      const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
      const press = (name: string) => fireEvent.click(breathing.getByRole("button", { name }));

      expect(timer.textContent).toBe("01:00");
      advance(5_000);
      expect(timer.textContent).toBe("01:00");

      press("Mulai latihan");
      advance(5_000);
      expect(status.textContent).toBe("Hembuskan napas");
      expect(timer.textContent).toBe("00:55");

      press("Jeda latihan");
      advance(10_000);
      expect(status.textContent).toBe("Latihan dijeda");
      expect(timer.textContent).toBe("00:55");

      press("Lanjutkan latihan");
      expect(status.textContent).toBe("Hembuskan napas");
      advance(55_000);
      expect(timer.textContent).toBe("00:00");
      expect(status.textContent).toBe("Latihan selesai");
      expect(breathing.getByRole("button", { name: "Lanjut ke pemicu" })).toBeTruthy();

      press("Ulangi latihan");
      expect(timer.textContent).toBe("01:00");
      expect(status.textContent).toBe("Tarik napas");
    } finally {
      cleanup();
      vi.useRealTimers();
    }
  });

  it("starts the guide and moves focus without requiring a trigger or intensity", () => {
    renderWithQueryClient(<JedaPage />);
    const intro = screen.getByRole("heading", { level: 1 }).closest("header")!;
    const initialCopy = intro.textContent;
    fireEvent.click(screen.getByRole("button", { name: "Lewati ke pemicu" }));
    const choices = screen.getByRole("list", { name: "Pilihan pemicu Jeda" });
    expect(choices.closest("details")).toBeNull();
    expect(within(choices).getAllByRole("button")).toHaveLength(5);
    expect(screen.getByText(/Panduan singkat saat dorongan berjudi muncul/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Berhenti sejenak dari layar" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Lewati pemicu" }));

    const guide = screen.getByRole("heading", { name: "Coba langkah ini" });
    expect(document.activeElement).toBe(guide);
    expect(intro.textContent).toBe(initialCopy);

    const guideRegion = screen.getByRole("region", { name: "Coba langkah ini" });
    expect(within(guideRegion).getByRole("checkbox", { name: /Berhenti sejenak dari layar/ })).toBeTruthy();
    const check = within(guideRegion).getByText("Cek dorongan (opsional)");
    expect(check.closest("details")?.open).toBe(false);
    fireEvent.click(check);
    expect(check.closest("details")?.open).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Lihat pilihan bantuan" }));
    const support = screen.getByRole("region", { name: "Dukungan dan refleksi" });
    expect(intro.textContent).toBe(initialCopy);
    expect(within(support).getAllByRole("link")[0]?.textContent).toBe("Buka Rujukan Resmi");
    expect(within(support).getByText("Cek dorongan (opsional)").closest("details")?.open).toBe(false);
  });

  it("shows the guide after one choice and keeps work when returning to the same trigger", () => {
    renderWithQueryClient(<JedaPage />);
    fireEvent.click(screen.getByRole("button", { name: "Lewati ke pemicu" }));
    const choose = () => fireEvent.click(screen.getByRole("button", { name: "Pemicu lainnya" }));

    choose();
    const guide = screen.getByRole("heading", { name: "Coba langkah ini" });
    expect(document.activeElement).toBe(guide);
    expect(screen.queryByRole("list", { name: "Pilihan pemicu Jeda" })).toBeNull();
    expect(screen.getByText("Panduan", { selector: "li" }).getAttribute("aria-current")).toBe("step");
    fireEvent.click(screen.getByRole("checkbox", { name: /Berhenti sejenak dari layar/ }));

    fireEvent.click(screen.getByRole("button", { name: "Kembali ke pilihan pemicu" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Apa yang memicu doronganmu?" }));
    expect(screen.queryByRole("heading", { name: "Coba langkah ini" })).toBeNull();
    choose();
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: /Berhenti sejenak dari layar/ }).checked).toBe(true);
  });
});
