import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { makeAssignment } from "@/test/karya-fixture";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { AssignmentDetail } from "./assignment-detail";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

const ASSIGNMENT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function errorResponse(code: string, status: number): Response {
  return jsonResponse(
    { error: { code, message: code, requestId: "req-test" } },
    status,
  );
}

function stubAuthenticatedUser() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
}

const DETAIL_URL = `/karya/assignments/${ASSIGNMENT_ID}`;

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
  window.history.replaceState(null, "", "/");
});

describe("AssignmentDetail", () => {
  it("links to the dedicated room for the current assignment", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).endsWith(DETAIL_URL)) {
          return jsonResponse({ data: makeAssignment({ status: "SUBMITTED" }) });
        }
        throw new Error(`Unexpected request: ${String(input)}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    const discussionLink = await screen.findByRole("link", { name: "Diskusi dengan mitra" });
    expect(discussionLink.getAttribute("href")).toBe(`/karya/saya/${ASSIGNMENT_ID}/diskusi`);
  });

  it("starts an assigned job with an Idempotency-Key", async () => {
    stubAuthenticatedUser();
    const posts: Array<{ url: string; key: string | null }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith(`${DETAIL_URL}/start`) && method === "POST") {
          posts.push({
            url,
            key: new Headers(init?.headers).get("Idempotency-Key"),
          });
          return jsonResponse({ data: makeAssignment({ status: "IN_PROGRESS" }) }, 201);
        }
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({ data: makeAssignment() });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    fireEvent.click(await screen.findByRole("button", { name: /Mulai kerjakan/i }));

    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]?.key).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("submits text deliverable with a held Idempotency-Key", async () => {
    stubAuthenticatedUser();
    const submissions: Array<{
      key: string | null;
      body: Record<string, unknown>;
    }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith(`${DETAIL_URL}/submissions`) && method === "POST") {
          submissions.push({
            key: new Headers(init?.headers).get("Idempotency-Key"),
            body: JSON.parse(String(init?.body)) as Record<string, unknown>,
          });
          return jsonResponse({ data: makeAssignment({ status: "SUBMITTED" }) }, 201);
        }
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({ data: makeAssignment() });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    fireEvent.change(await screen.findByLabelText("Hasil pekerjaan"), {
      target: { value: "Ringkasan artikel sudah selesai." },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Kirim hasil$/i }));

    await waitFor(() => expect(submissions).toHaveLength(1));
    expect(submissions[0]?.body).toMatchObject({
      textBody: "Ringkasan artikel sudah selesai.",
      files: [],
    });
    expect(submissions[0]?.key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(
      await screen.findByText(/Hasil pekerjaan terkirim/i),
    ).toBeTruthy();
  });

  it("requires a file when the deliverable type is FILE", async () => {
    stubAuthenticatedUser();
    const submissions: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`${DETAIL_URL}/submissions`)) {
          submissions.push(init?.body);
          return jsonResponse({ data: makeAssignment({ status: "SUBMITTED" }) }, 201);
        }
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({
            data: makeAssignment({ deliverableTypeSnapshot: "FILE" }),
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    fireEvent.click(await screen.findByRole("button", { name: /^Kirim hasil$/i }));

    expect(
      await screen.findByText(/Lampirkan minimal satu berkas/i),
    ).toBeTruthy();
    expect(submissions).toHaveLength(0);
  });

  it("uploads an MP4 privately before submitting a video deliverable", async () => {
    stubAuthenticatedUser();
    const objectKey = `karya/assignments/${ASSIGNMENT_ID}/submissions/hasil.mp4`;
    const uploadUrl = `https://storage.example.invalid/signed-upload/${objectKey}`;
    const submissionRequests: unknown[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith(DETAIL_URL)) {
        return jsonResponse({ data: makeAssignment({ deliverableTypeSnapshot: "VIDEO" }) });
      }
      if (url.endsWith("/uploads/sign")) {
        return jsonResponse({ data: { objectKey, uploadUrl } }, 201);
      }
      if (url === uploadUrl && init?.method === "PUT") {
        return new Response(null, { status: 200 });
      }
      if (url.endsWith(`${DETAIL_URL}/submissions`)) {
        submissionRequests.push(JSON.parse(String(init?.body)));
        return jsonResponse({ data: makeAssignment({ status: "SUBMITTED" }) }, 201);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    const fileInput = await screen.findByLabelText("Video hasil");
    expect(fileInput.getAttribute("accept")).toContain("video/mp4");
    expect(fileInput.getAttribute("aria-describedby")).toContain("submission-files-hint");
    const submit = screen.getByRole("button", { name: /^Kirim hasil$/i });
    fireEvent.click(submit);
    expect(screen.getByRole("alert").textContent).toContain("Lampirkan minimal satu video MP4");
    expect(submissionRequests).toHaveLength(0);

    const mp4 = new File(["video"], "hasil.mp4", { type: "video/mp4" });
    fireEvent.change(fileInput, { target: { files: [mp4] } });
    fireEvent.click(submit);
    await waitFor(() => expect(submissionRequests).toEqual([
      { files: [{ objectKey, mime: "video/mp4", sizeBytes: 5 }] },
    ]));
    expect(fetchMock).toHaveBeenCalledWith(uploadUrl, {
      method: "PUT", body: mp4, headers: { "Content-Type": "video/mp4" },
    });
  });

  it("shows the partner revision note and lets the worker resubmit", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({
            data: makeAssignment({
              status: "REVISION_REQUESTED",
              revisionsUsed: 1,
              submissions: [
                {
                  id: "sub-1",
                  version: 1,
                  textBody: "hasil pertama",
                  submittedAt: "2026-12-04T00:00:00.000Z",
                  files: [],
                  review: {
                    id: "rev-1",
                    reviewerId: "partner-1",
                    decision: "REVISE",
                    reason: "Perbaiki bagian penutup.",
                    createdAt: "2026-12-04T00:00:00.000Z",
                  },
                },
              ],
            }),
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    expect(await screen.findByText("Catatan revisi mitra")).toBeTruthy();
    expect(screen.getAllByText(/Perbaiki bagian penutup\./).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByRole("heading", { name: /Kirim perbaikan/i }),
    ).toBeTruthy();
  });

  it("confirms payment only when the partner proof is waiting", async () => {
    stubAuthenticatedUser();
    let confirmed = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith(`${DETAIL_URL}/confirm-payment`) && method === "POST") {
          confirmed = true;
          return jsonResponse({ data: makeAssignment({ status: "PAID" }) }, 201);
        }
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({
            data: makeAssignment({
              status: "PROOF_SUBMITTED",
              payment: {
                id: "pay-1",
                amountIdr: "20000",
                status: "PROOF_SUBMITTED",
                proofObjectKey: "key",
                paidClaimedAt: "2026-12-04T00:00:00.000Z",
                confirmedAt: null,
                createdAt: "2026-12-04T00:00:00.000Z",
                updatedAt: "2026-12-04T00:00:00.000Z",
              },
            }),
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /Saya sudah menerima pembayaran/i,
      }),
    );

    await waitFor(() => expect(confirmed).toBe(true));
  });

  it("opens the partner payment proof through a signed download", async () => {
    stubAuthenticatedUser();
    const openSpy = vi.fn();
    vi.stubGlobal("open", openSpy);
    const downloads: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith("/uploads/sign-download") && method === "POST") {
          downloads.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
          return jsonResponse({
            data: {
              objectKey: "proof-key",
              downloadUrl: "https://storage.example/download?token=d",
              expiresInSeconds: 300,
            },
          });
        }
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({
            data: makeAssignment({
              status: "PROOF_SUBMITTED",
              payment: {
                id: "pay-1",
                amountIdr: "20000",
                status: "PROOF_SUBMITTED",
                proofObjectKey: "proof-key",
                paidClaimedAt: "2026-12-04T00:00:00.000Z",
                confirmedAt: null,
                createdAt: "2026-12-04T00:00:00.000Z",
                updatedAt: "2026-12-04T00:00:00.000Z",
              },
            }),
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Lihat bukti pembayaran/i }),
    );

    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(downloads[0]).toMatchObject({
      assignmentId: ASSIGNMENT_ID,
      objectKey: "proof-key",
    });
    expect(openSpy).toHaveBeenCalled();
  });

  it("does not offer confirmation before the partner sends proof", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ data: makeAssignment({ status: "APPROVED" }) })),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    await screen.findByText("Disetujui");
    expect(
      screen.queryByRole("button", { name: /Saya sudah menerima pembayaran/i }),
    ).toBeNull();
  });

  it("opens a dispute with a reason of at least ten characters", async () => {
    stubAuthenticatedUser();
    const disputes: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith(`${DETAIL_URL}/disputes`) && method === "POST") {
          disputes.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
          return jsonResponse(
            {
              data: {
                id: "dispute-1",
                assignmentId: ASSIGNMENT_ID,
                openedBy: "worker-1",
                openedByUsername: "pekerja_uji",
                previousStatus: "SUBMITTED",
                reason: "Mitra tidak membayar setelah disetujui.",
                status: "OPEN",
                resolution: null,
                resolvedBy: null,
                resolvedAt: null,
                createdAt: "2026-12-05T00:00:00.000Z",
                updatedAt: "2026-12-05T00:00:00.000Z",
              },
            },
            201,
          );
        }
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({ data: makeAssignment({ status: "SUBMITTED" }) });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    fireEvent.click(await screen.findByRole("button", { name: /Ajukan sengketa/i }));

    const reason = await screen.findByLabelText("Alasan sengketa");
    fireEvent.change(reason, { target: { value: "pendek" } });
    fireEvent.click(screen.getByRole("button", { name: /Kirim sengketa/i }));

    expect(await screen.findByText(/minimal 10 karakter/i)).toBeTruthy();
    expect(disputes).toHaveLength(0);

    fireEvent.change(reason, {
      target: { value: "Mitra tidak membayar setelah disetujui." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Kirim sengketa/i }));

    await waitFor(() => expect(disputes).toHaveLength(1));
    expect(disputes[0]).toMatchObject({
      reason: "Mitra tidak membayar setelah disetujui.",
    });
  });

  it("maps a 409 to reload copy instead of a raw API message", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith(`${DETAIL_URL}/start`) && method === "POST") {
          return errorResponse("INVALID_STATE", 409);
        }
        if (url.endsWith(DETAIL_URL)) {
          return jsonResponse({ data: makeAssignment() });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    fireEvent.click(await screen.findByRole("button", { name: /Mulai kerjakan/i }));

    expect(
      await screen.findByText(/Status pekerjaan sudah berubah/i),
    ).toBeTruthy();
  });

  it("shows a not-found state when the assignment is not the worker's", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => errorResponse("NOT_FOUND", 404)),
    );

    renderWithQueryClient(<AssignmentDetail assignmentId={ASSIGNMENT_ID} />);

    expect(await screen.findByText("Tugas tidak ditemukan")).toBeTruthy();
  });
});
