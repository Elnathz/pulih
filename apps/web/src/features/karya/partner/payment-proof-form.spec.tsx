import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { makeAssignment } from "@/test/karya-fixture";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { PaymentProofForm } from "./payment-proof-form";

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

function stubAuthenticatedUser() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
}

const AWAITING = makeAssignment({
  status: "AWAITING_PAYMENT",
  rewardSnapshot: "20000",
  payment: {
    id: "pay-1",
    amountIdr: "20000",
    status: "AWAITING",
    proofObjectKey: null,
    paidClaimedAt: null,
    confirmedAt: null,
    createdAt: "2026-12-04T00:00:00.000Z",
    updatedAt: "2026-12-04T00:00:00.000Z",
  },
});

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

describe("PaymentProofForm", () => {
  it("shows the locked amount from the reward snapshot", () => {
    stubAuthenticatedUser();
    vi.stubGlobal("fetch", vi.fn());

    renderWithQueryClient(
      <PaymentProofForm
        assignment={AWAITING}
        userId="u1"
        onSubmitted={() => {}}
      />,
    );

    expect(screen.getByText("Rp 20.000")).toBeTruthy();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("uploads the proof and sends the snapshot amount", async () => {
    stubAuthenticatedUser();
    let proofBody: Record<string, unknown> | null = null;
    let uploaded = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith("/uploads/sign")) {
          return jsonResponse(
            {
              data: {
                objectKey: "karya/assignments/a/payment-proof/bukti.png",
                uploadUrl: "https://storage.example/upload/sign/x?token=t",
                token: "t",
                expiresInSeconds: 120,
                maxBytes: 5_242_880,
              },
            },
            201,
          );
        }
        if (url.startsWith("https://storage.example/")) {
          uploaded = true;
          return new Response(null, { status: 200 });
        }
        if (
          url.endsWith(`/karya/assignments/${ASSIGNMENT_ID}/payment-proof`) &&
          method === "POST"
        ) {
          proofBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
          return jsonResponse({ data: AWAITING }, 201);
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(
      <PaymentProofForm
        assignment={AWAITING}
        userId="u1"
        onSubmitted={() => {}}
      />,
    );

    const file = new File([new Uint8Array(16)], "bukti.png", {
      type: "image/png",
    });
    fireEvent.change(screen.getByLabelText("Bukti pembayaran"), {
      target: { files: [file] },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Kirim bukti pembayaran/i }),
    );

    await waitFor(() => expect(proofBody).not.toBeNull());
    expect(uploaded).toBe(true);
    expect(proofBody).toMatchObject({
      proofObjectKey: "karya/assignments/a/payment-proof/bukti.png",
      amountIdr: "20000",
    });
  });

  it("blocks a file type outside the payment allowlist", async () => {
    stubAuthenticatedUser();
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    renderWithQueryClient(
      <PaymentProofForm
        assignment={AWAITING}
        userId="u1"
        onSubmitted={() => {}}
      />,
    );

    const file = new File([new Uint8Array(16)], "bukti.gif", {
      type: "image/gif",
    });
    fireEvent.change(screen.getByLabelText("Bukti pembayaran"), {
      target: { files: [file] },
    });

    expect(await screen.findByText(/Jenis berkas tidak didukung/i)).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
