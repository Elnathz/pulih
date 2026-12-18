import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { PartnerChatInbox } from "./partner-chat-inbox";

vi.mock("@/features/auth/use-session", () => ({
  useSession: () => ({ userId: "supabase-account", status: "masuk", loading: false }),
}));

vi.mock("@/features/auth/profile-form", () => ({
  useProfile: () => ({ data: { id: "partner-profile" } }),
}));

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => null,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function respondWith(data: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ data })));
}

describe("PartnerChatInbox", () => {
  it("links only the conversations where the account participates as a partner", async () => {
    const partner = { userId: "partner-profile", username: "studio", roleLabel: "Mitra" };
    const worker = { userId: "worker-profile", username: "sari", roleLabel: "Peserta" };
    const conversation = {
      id: "room-1", kind: "JOB", assignmentId: "task-1",
      contextTitle: "Karya: Periksa ejaan", status: "OPEN", canWrite: true,
      unreadCount: 2, lastMessageAt: "2026-12-18T09:00:00Z",
      participants: [partner, worker],
    };
    respondWith([
      conversation,
      { ...conversation, id: "room-2", contextTitle: "Tugas saya", participants: [
        { ...partner, roleLabel: "Peserta" }, { ...worker, roleLabel: "Mitra" },
      ] },
      { ...conversation, id: "room-3", kind: "CONSULTATION", contextTitle: "Konsultasi pribadi" },
    ]);
    renderWithQueryClient(<PartnerChatInbox />);

    const link = await screen.findByRole("link", { name: /Periksa ejaan/ });
    expect(link.getAttribute("href")).toBe("/partner/chat/task-1");
    expect(link.textContent).toContain("sari");
    expect(link.textContent).toContain("2 belum dibaca");
    expect(screen.queryByText("Tugas saya")).toBeNull();
    expect(screen.queryByText("Konsultasi pribadi")).toBeNull();
  });

  it("provides an entry point from assignments when no conversation exists", async () => {
    respondWith([]);
    renderWithQueryClient(<PartnerChatInbox />);
    expect(await screen.findByText("Belum ada percakapan")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Buka hasil masuk" }).getAttribute("href"))
      .toBe("/partner/hasil-masuk");
  });

  it("keeps completed conversations in a separate read-only history tab", async () => {
    respondWith([{
      id: "room-finished", kind: "JOB", assignmentId: "task-finished",
      contextTitle: "Karya: Tugas selesai", status: "READ_ONLY", canWrite: false,
      unreadCount: 0, lastMessageAt: null,
      participants: [{ userId: "partner-profile", username: "studio", roleLabel: "Mitra" }],
    }]);
    renderWithQueryClient(<PartnerChatInbox />);

    expect(screen.queryByRole("link", { name: /Tugas selesai/ })).toBeNull();
    fireEvent.click(await screen.findByRole("tab", { name: "Riwayat" }));
    expect((await screen.findByRole("link", { name: /Tugas selesai/ })).getAttribute("href"))
      .toBe("/partner/chat/task-finished");
  });
});
