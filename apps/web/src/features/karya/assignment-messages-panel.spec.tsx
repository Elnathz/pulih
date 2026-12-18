import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { AssignmentMessagesPanel } from "./assignment-messages-panel";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

const ASSIGNMENT_ID = "11111111-1111-4111-8111-111111111111";
const CONVERSATION_ID = "22222222-2222-4222-8222-222222222222";

const OPEN_CONVERSATION = {
  id: CONVERSATION_ID,
  kind: "JOB",
  assignmentId: ASSIGNMENT_ID,
  appointmentId: null,
  contextTitle: "Karya: Transkrip wawancara 15 menit",
  status: "OPEN",
  canWrite: true,
  unreadCount: 1,
  lastMessageAt: "2026-12-09T10:00:00.000Z",
  participants: [
    {
      userId: "user-1",
      username: "pekerjademo",
      roleLabel: "Peserta",
    },
    {
      userId: "partner-1",
      username: "mitrademo",
      roleLabel: "Mitra",
    },
  ],
  createdAt: "2026-12-09T09:00:00.000Z",
  updatedAt: "2026-12-09T10:00:00.000Z",
};

const MSG_FROM_PARTNER = {
  id: "33333333-3333-4333-8333-333333333333",
  conversationId: CONVERSATION_ID,
  senderId: "partner-1",
  senderUsername: "mitrademo",
  clientMessageId: "44444444-4444-4444-8444-444444444444",
  text: "Format file bebas pakai PDF atau DOCX ya.",
  isMine: false,
  createdAt: "2026-12-09T10:00:00.000Z",
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setSupabaseDouble(null);
});

describe("AssignmentMessagesPanel", () => {
  it("shows the queued message immediately and replaces its clock after the server saves it", async () => {
    let save!: (result: Response) => void;
    let clientMessageId = "";
    const waiting = new Promise<Response>((resolve) => { save = resolve; });
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, options?: RequestInit) => {
      if (String(input).endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
        return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 0 } });
      }
      if (options?.method === "POST") {
        clientMessageId = JSON.parse(String(options.body)).clientMessageId;
        return waiting;
      }
      return jsonResponse({ data: [], meta: { hasMore: false } });
    }));
    renderWithQueryClient(<AssignmentMessagesPanel assignmentId={ASSIGNMENT_ID} userId="user-1" />);
    fireEvent.change(await screen.findByLabelText("Tulis pesan"), { target: { value: "Saya mulai hari ini." } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim pesan" }));

    expect(screen.getByText("Saya mulai hari ini.")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Sedang dikirim" })).toBeTruthy();
    await waitFor(() => expect(clientMessageId).not.toBe(""));
    save(jsonResponse({ data: {
      ...MSG_FROM_PARTNER, clientMessageId, text: "Saya mulai hari ini.", senderId: "user-1", isMine: true,
    } }, 201));

    expect(await screen.findByRole("img", { name: "Terkirim" })).toBeTruthy();
    expect(screen.getAllByText("Saya mulai hari ini.")).toHaveLength(1);
    expect(screen.queryByRole("img", { name: "Sedang dikirim" })).toBeNull();
  });

  it("opens assignment conversation, renders messages, and marks incoming message read", async () => {
    const readCalls: { url: string; body: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: OPEN_CONVERSATION });
        }
        if (url.includes(`/conversations/${CONVERSATION_ID}/messages`)) {
          return jsonResponse({
            data: [MSG_FROM_PARTNER],
            meta: { hasMore: false, nextCursor: "cur-1" },
          });
        }
        if (url.endsWith(`/conversations/${CONVERSATION_ID}/read`)) {
          readCalls.push({
            url,
            body: init?.body ? JSON.parse(String(init.body)) : null,
          });
          return jsonResponse({
            data: {
              conversationId: CONVERSATION_ID,
              lastReadMessageId: MSG_FROM_PARTNER.id,
              markedAt: "2026-12-09T10:01:00.000Z",
            },
          });
        }
        return jsonResponse({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    expect(
      await screen.findByText("Format file bebas pakai PDF atau DOCX ya."),
    ).toBeTruthy();
    expect(screen.getByLabelText("Tulis pesan")).toBeTruthy();

    await waitFor(() => {
      expect(readCalls).toHaveLength(1);
      expect(readCalls[0]?.body).toEqual({
        lastReadMessageId: MSG_FROM_PARTNER.id,
      });
    });
  });

  it("reuses clientMessageId when retrying the same text after a 503 error", async () => {
    const sentClientIds: string[] = [];
    let attempt = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 0 } });
        }
        if (
          url.includes(`/conversations/${CONVERSATION_ID}/messages`) &&
          init?.method === "POST"
        ) {
          attempt += 1;
          const payload = JSON.parse(String(init.body)) as {
            clientMessageId: string;
            text: string;
          };
          sentClientIds.push(payload.clientMessageId);
          if (attempt === 1) {
            return jsonResponse(
              { error: { code: "SERVICE_UNAVAILABLE", message: "Down" } },
              503,
            );
          }
          return jsonResponse(
            {
              data: {
                id: "55555555-5555-4555-8555-555555555555",
                conversationId: CONVERSATION_ID,
                senderId: "user-1",
                senderUsername: "pekerjademo",
                clientMessageId: payload.clientMessageId,
                text: payload.text,
                isMine: true,
                createdAt: "2026-12-09T10:02:00.000Z",
              },
            },
            201,
          );
        }
        return jsonResponse({ data: [], meta: { hasMore: false } });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    const textarea = await screen.findByLabelText("Tulis pesan");
    fireEvent.change(textarea, { target: { value: "Siap, saya kirim sore ini." } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim pesan" }));

    expect(
      await screen.findByText(/Layanan diskusi sedang tidak tersedia/i),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Gagal dikirim. Coba lagi/i }));

    expect(
      await screen.findByText("Siap, saya kirim sore ini."),
    ).toBeTruthy();
    await waitFor(() => expect(sentClientIds).toHaveLength(2));
    expect(sentClientIds[0]).toBe(sentClientIds[1]);
  });

  it("blocks < and > characters client-side and surfaces 429 retry guidance", async () => {
    const postCalls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 0 } });
        }
        if (
          url.includes(`/conversations/${CONVERSATION_ID}/messages`) &&
          init?.method === "POST"
        ) {
          postCalls.push(url);
          return jsonResponse(
            { error: { code: "TOO_MANY_REQUESTS", message: "Rate limit" } },
            429,
            { "Retry-After": "45" },
          );
        }
        return jsonResponse({ data: [], meta: { hasMore: false } });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    const textarea = await screen.findByLabelText("Tulis pesan");
    fireEvent.change(textarea, { target: { value: "<script>alert(1)</script>" } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim pesan" }));

    expect(
      await screen.findByText("Pesan tidak boleh mengandung karakter < atau >."),
    ).toBeTruthy();
    expect(postCalls).toHaveLength(0);

    fireEvent.change(textarea, { target: { value: "Halo, ada pembaruan." } });
    fireEvent.click(screen.getByRole("button", { name: "Kirim pesan" }));

    expect(
      await screen.findByText("Terlalu banyak pesan dikirim. Tunggu 45 detik lalu coba lagi."),
    ).toBeTruthy();
    expect(postCalls).toHaveLength(1);
  });

  it("loads older messages via before cursor and polls forward with cursor", async () => {
    const requestedUrls: string[] = [];
    let pollCount = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        requestedUrls.push(url);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 0 } });
        }
        if (url.includes("before=prev-1")) {
          return jsonResponse({
            data: [
              {
                ...MSG_FROM_PARTNER,
                id: "00000000-0000-4000-8000-000000000001",
                text: "Pesan pembuka sebelumnya.",
                createdAt: "2026-12-09T09:15:00.000Z",
              },
            ],
            meta: { hasMore: false },
          });
        }
        if (url.includes("cursor=next-1")) {
          pollCount += 1;
          if (pollCount === 1) {
            // Empty poll must keep `next-1` intact for the subsequent poll.
            return jsonResponse({ data: [], meta: { hasMore: false } });
          }
          return jsonResponse({
            data: [
              {
                ...MSG_FROM_PARTNER,
                id: "66666666-6666-4666-8666-666666666666",
                text: "Pesan baru dari polling.",
                createdAt: "2026-12-09T10:05:00.000Z",
              },
            ],
            meta: { hasMore: false, nextCursor: "next-2" },
          });
        }
        if (url.includes(`/conversations/${CONVERSATION_ID}/messages`)) {
          return jsonResponse({
            data: [MSG_FROM_PARTNER],
            meta: { hasMore: true, prevCursor: "prev-1", nextCursor: "next-1" },
          });
        }
        return jsonResponse({
          data: {
            conversationId: CONVERSATION_ID,
            lastReadMessageId: "66666666-6666-4666-8666-666666666666",
            markedAt: "2026-12-09T10:05:01.000Z",
          },
        });
      }),
    );

    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    expect(
      await screen.findByText("Format file bebas pakai PDF atau DOCX ya."),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Muat pesan sebelumnya" }),
    );
    expect(
      await screen.findByText("Pesan pembuka sebelumnya."),
    ).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    vi.useRealTimers();

    expect(
      await screen.findByText("Pesan baru dari polling."),
    ).toBeTruthy();
    expect(
      requestedUrls.filter((u) => u.includes("cursor=next-1")).length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("shows only history when assignment is PAID / READ_ONLY", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({
            data: {
              ...OPEN_CONVERSATION,
              status: "READ_ONLY",
              canWrite: false,
              unreadCount: 0,
            },
          });
        }
        return jsonResponse({
          data: [MSG_FROM_PARTNER],
          meta: { hasMore: false },
        });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="PAID"
        userId="user-1"
      />,
    );

    expect(await screen.findByText("Hanya baca")).toBeTruthy();
    expect(
      screen.getByText(/Diskusi berstatus hanya-baca karena pembayaran tugas sudah dikonfirmasi selesai/i),
    ).toBeTruthy();

    expect(screen.queryByLabelText("Tulis pesan")).toBeNull();
    expect(screen.queryByRole("button", { name: "Kirim pesan" })).toBeNull();
    expect(await screen.findByText(MSG_FROM_PARTNER.text)).toBeTruthy();
  });

  it("keeps polling on schedule even while the user keeps typing in draft", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const pollUrls: string[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 0 } });
        }
        if (url.includes("cursor=next-1")) {
          pollUrls.push(url);
          return jsonResponse({
            data: [
              {
                ...MSG_FROM_PARTNER,
                id: "77777777-7777-4777-8777-777777777777",
                text: "Pesan masuk saat sedang mengetik.",
                createdAt: "2026-12-09T10:06:00.000Z",
              },
            ],
            meta: { hasMore: false, nextCursor: "next-2" },
          });
        }
        return jsonResponse({
          data: [MSG_FROM_PARTNER],
          meta: { hasMore: false, nextCursor: "next-1" },
        });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    const textarea = await screen.findByLabelText("Tulis pesan");
    expect(
      await screen.findByText("Format file bebas pakai PDF atau DOCX ya."),
    ).toBeTruthy();

    // Simulate active typing every 2s across the 10s poll window.
    for (let step = 1; step <= 5; step += 1) {
      fireEvent.change(textarea, { target: { value: `Draf ke-${step}` } });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_000);
      });
    }
    vi.useRealTimers();

    expect(
      await screen.findByText("Pesan masuk saat sedang mengetik."),
    ).toBeTruthy();
    expect(pollUrls.length).toBeGreaterThanOrEqual(1);
  });

  it("retries POST /read after a failed attempt without waiting for a new message", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    let readAttempts = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 1 } });
        }
        if (url.endsWith(`/conversations/${CONVERSATION_ID}/read`)) {
          readAttempts += 1;
          if (readAttempts === 1) {
            return jsonResponse(
              { error: { code: "SERVICE_UNAVAILABLE", message: "Down" } },
              503,
            );
          }
          return jsonResponse({
            data: {
              conversationId: CONVERSATION_ID,
              lastReadMessageId: MSG_FROM_PARTNER.id,
              markedAt: "2026-12-09T10:02:00.000Z",
            },
          });
        }
        return jsonResponse({
          data: [MSG_FROM_PARTNER],
          meta: { hasMore: false },
        });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(readAttempts).toBe(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    vi.useRealTimers();

    await waitFor(() => {
      expect(readAttempts).toBe(2);
    });
  });

  it("marks newest unread incoming message read even when followed by caller's own message", async () => {
    const readBodies: Array<{ lastReadMessageId: string }> = [];
    const ownReply = {
      id: "88888888-8888-4888-8888-888888888888",
      conversationId: CONVERSATION_ID,
      senderId: "user-1",
      senderUsername: "pekerjademo",
      clientMessageId: "99999999-9999-4999-8999-999999999999",
      text: "Baik, segera saya unggah.",
      isMine: true,
      createdAt: "2026-12-09T10:03:00.000Z",
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 1 } });
        }
        if (url.endsWith(`/conversations/${CONVERSATION_ID}/read`)) {
          readBodies.push(
            JSON.parse(String(init?.body)) as { lastReadMessageId: string },
          );
          return jsonResponse({
            data: {
              conversationId: CONVERSATION_ID,
              lastReadMessageId: MSG_FROM_PARTNER.id,
              markedAt: "2026-12-09T10:04:00.000Z",
            },
          });
        }
        return jsonResponse({
          data: [MSG_FROM_PARTNER, ownReply],
          meta: { hasMore: false },
        });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    expect(await screen.findByText("Baik, segera saya unggah.")).toBeTruthy();

    await waitFor(() => {
      expect(readBodies).toEqual([{ lastReadMessageId: MSG_FROM_PARTNER.id }]);
    });
  });

  it("serializes POST /read so M2 waits until pending POST /read for M1 settles", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });

    const M2 = {
      ...MSG_FROM_PARTNER,
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      clientMessageId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      text: "Pesan M2 baru masuk saat M1 masih pending.",
      createdAt: "2026-12-09T10:05:00.000Z",
    };

    const readOrder: string[] = [];
    let releaseM1!: (res: Response) => void;
    const m1Pending = new Promise<Response>((resolve) => {
      releaseM1 = resolve;
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 1 } });
        }
        if (url.includes("cursor=next-1")) {
          return jsonResponse({
            data: [M2],
            meta: { hasMore: false, nextCursor: "next-2" },
          });
        }
        if (url.endsWith(`/conversations/${CONVERSATION_ID}/read`)) {
          const payload = JSON.parse(String(init?.body)) as {
            lastReadMessageId: string;
          };
          readOrder.push(payload.lastReadMessageId);
          if (payload.lastReadMessageId === MSG_FROM_PARTNER.id) {
            return m1Pending;
          }
          return jsonResponse({
            data: {
              conversationId: CONVERSATION_ID,
              lastReadMessageId: payload.lastReadMessageId,
              markedAt: "2026-12-09T10:05:05.000Z",
            },
          });
        }
        return jsonResponse({
          data: [MSG_FROM_PARTNER],
          meta: { hasMore: false, nextCursor: "next-1" },
        });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    // Wait for M1 to render and flush accessToken() + POST /read start.
    expect(
      await screen.findByText("Format file bebas pakai PDF atau DOCX ya."),
    ).toBeTruthy();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(readOrder).toEqual([MSG_FROM_PARTNER.id]);

    // Advance 10s poll while M1's POST /read is still pending; M2 arrives in UI.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    vi.useRealTimers();

    expect(
      await screen.findByText("Pesan M2 baru masuk saat M1 masih pending."),
    ).toBeTruthy();

    // M2 must NOT fire while M1 is still pending.
    expect(readOrder).toEqual([MSG_FROM_PARTNER.id]);

    // Resolve M1; panel must immediately follow up with serialized POST /read M2.
    await act(async () => {
      releaseM1(
        jsonResponse({
          data: {
            conversationId: CONVERSATION_ID,
            lastReadMessageId: MSG_FROM_PARTNER.id,
            markedAt: "2026-12-09T10:05:01.000Z",
          },
        }),
      );
    });

    await waitFor(() => {
      expect(readOrder).toEqual([MSG_FROM_PARTNER.id, M2.id]);
    });
  });

  it("renders double check when peerReadThrough covers an outgoing message and single check otherwise", async () => {
    const firstMine = {
      id: "11111111-1111-4111-8111-000000000001",
      conversationId: CONVERSATION_ID,
      senderId: "user-1",
      senderUsername: "pekerjademo",
      clientMessageId: "22222222-2222-4222-8222-000000000001",
      text: "Sudah dibaca lawan bicara.",
      isMine: true,
      createdAt: "2026-12-09T10:00:00.000Z",
    };
    const secondMine = {
      id: "11111111-1111-4111-8111-000000000002",
      conversationId: CONVERSATION_ID,
      senderId: "user-1",
      senderUsername: "pekerjademo",
      clientMessageId: "22222222-2222-4222-8222-000000000002",
      text: "Baru terkirim ke server.",
      isMine: true,
      createdAt: "2026-12-09T10:05:00.000Z",
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({
            data: {
              ...OPEN_CONVERSATION,
              unreadCount: 0,
              peerReadThrough: {
                messageId: firstMine.id,
                createdAt: firstMine.createdAt,
              },
            },
          });
        }
        return jsonResponse({ data: [firstMine, secondMine], meta: { hasMore: false } });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    expect(await screen.findByText("Sudah dibaca lawan bicara.")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Dibaca" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Terkirim" })).toBeTruthy();
  });

  it("edits and retracts own messages while active and shows Diedit / Pesan ditarik", async () => {
    const ownMsg = {
      id: "55555555-5555-4555-8555-000000000001",
      conversationId: CONVERSATION_ID,
      senderId: "user-1",
      senderUsername: "pekerjademo",
      clientMessageId: "66666666-6666-4666-8666-000000000001",
      text: "Teks awal pesan.",
      isMine: true,
      createdAt: "2026-12-09T10:01:00.000Z",
    };
    const mutations: Array<{ method: string; body?: unknown }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
          return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 0 } });
        }
        if (url.endsWith(`/conversations/${CONVERSATION_ID}/messages/${ownMsg.id}`) && method === "PATCH") {
          const parsed = JSON.parse(String(init?.body)) as { text: string };
          mutations.push({ method, body: parsed });
          return jsonResponse({
            data: { ...ownMsg, text: parsed.text, editedAt: "2026-12-09T10:02:00.000Z" },
          });
        }
        if (url.endsWith(`/conversations/${CONVERSATION_ID}/messages/${ownMsg.id}`) && method === "DELETE") {
          mutations.push({ method });
          return jsonResponse({
            data: { ...ownMsg, text: "", removedAt: "2026-12-09T10:03:00.000Z" },
          });
        }
        return jsonResponse({ data: [ownMsg], meta: { hasMore: false } });
      }),
    );

    renderWithQueryClient(
      <AssignmentMessagesPanel
        assignmentId={ASSIGNMENT_ID}
        assignmentStatus="IN_PROGRESS"
        userId="user-1"
      />,
    );

    expect(await screen.findByText("Teks awal pesan.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Opsi pesan" }));
    fireEvent.click(await screen.findByRole("button", { name: "Sunting" }));
    expect(screen.getByText("Menyunting pesan")).toBeTruthy();

    const textarea = screen.getByLabelText("Tulis pesan");
    fireEvent.change(textarea, { target: { value: "Teks sudah disunting." } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan suntingan" }));

    expect(await screen.findByText("Teks sudah disunting.")).toBeTruthy();
    expect(screen.getByText("Diedit")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Opsi pesan" }));
    fireEvent.click(await screen.findByRole("button", { name: "Tarik pesan" }));
    const confirmButtons = await screen.findAllByRole("button", { name: "Tarik pesan" });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    expect(await screen.findByText("Pesan ditarik")).toBeTruthy();
    expect(mutations).toEqual([
      { method: "PATCH", body: { text: "Teks sudah disunting." } },
      { method: "DELETE" },
    ]);
  });

  it("rejects non-image attachments and sends valid PNG photos via multipart upload", async () => {
    const createObjectUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview");
    const revokeObjectUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const photoPosts: FormData[] = [];

    try {
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          if (url.endsWith(`/conversations/for-assignment/${ASSIGNMENT_ID}`)) {
            return jsonResponse({ data: { ...OPEN_CONVERSATION, unreadCount: 0 } });
          }
          if (url.endsWith(`/conversations/${CONVERSATION_ID}/messages/photo`) && init?.method === "POST") {
            const form = init.body as FormData;
            photoPosts.push(form);
            return jsonResponse({
              data: {
                id: "77777777-7777-4777-8777-000000000001",
                conversationId: CONVERSATION_ID,
                senderId: "user-1",
                senderUsername: "pekerjademo",
                clientMessageId: String(form.get("clientMessageId")),
                text: String(form.get("text") ?? ""),
                photo: { mimeType: "image/png" },
                isMine: true,
                createdAt: "2026-12-09T10:04:00.000Z",
              },
            }, 201);
          }
          if (url.endsWith("/photo")) {
            return jsonResponse({
              data: { url: "https://storage.example/photo.png", expiresIn: 60 },
            });
          }
          return jsonResponse({ data: [], meta: { hasMore: false } });
        }),
      );

      const { container } = renderWithQueryClient(
        <AssignmentMessagesPanel
          assignmentId={ASSIGNMENT_ID}
          assignmentStatus="IN_PROGRESS"
          userId="user-1"
        />,
      );

      await screen.findByLabelText("Tulis pesan");
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
      expect(fileInput).toBeTruthy();

      const pdf = new File(["%PDF-1.4"], "hasil.pdf", { type: "application/pdf" });
      fireEvent.change(fileInput, { target: { files: [pdf] } });
      expect(await screen.findByText(/Pilih foto JPEG atau PNG/i)).toBeTruthy();

      const png = new File(["pngbytes"], "progres.png", { type: "image/png" });
      fireEvent.change(fileInput, { target: { files: [png] } });
      expect(await screen.findByText("progres.png")).toBeTruthy();

      fireEvent.change(screen.getByLabelText("Tulis pesan"), {
        target: { value: "Ini progres terbaru." },
      });
      fireEvent.click(screen.getByRole("button", { name: "Kirim pesan" }));

      expect(await screen.findByText("Ini progres terbaru.")).toBeTruthy();
      await waitFor(() => expect(photoPosts).toHaveLength(1));
      expect(photoPosts[0].get("text")).toBe("Ini progres terbaru.");
      expect(photoPosts[0].get("file")).toBeInstanceOf(File);
    } finally {
      createObjectUrl.mockRestore();
      revokeObjectUrl.mockRestore();
    }
  });
});
