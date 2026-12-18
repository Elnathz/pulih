import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { getSignedDownloadUrl, signAndUpload, uploadValidationError } from "./upload";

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

function makeFile(
  name: string,
  type: string,
  size = 1_024,
): File {
  return new File([new Uint8Array(size)], name, { type });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("upload validation", () => {
  it("accepts only MP4 files for video submissions", () => {
    const mp4 = makeFile("hasil.MP4", "video/mp4");
    expect(uploadValidationError("KARYA_SUBMISSION", mp4, "VIDEO")).toBeNull();
    expect(uploadValidationError("KARYA_SUBMISSION", mp4)).not.toBeNull();
    expect(uploadValidationError("KARYA_PAYMENT_PROOF", mp4, "VIDEO")).not.toBeNull();
    expect(uploadValidationError(
      "KARYA_SUBMISSION", makeFile("hasil.pdf", "video/mp4"), "VIDEO",
    )).not.toBeNull();
    expect(uploadValidationError(
      "KARYA_SUBMISSION", makeFile("hasil.pdf", "application/pdf"), "VIDEO",
    )).not.toBeNull();
  });

  it("rejects types outside the submission allowlist", () => {
    const file = makeFile("hasil.exe", "application/x-msdownload");
    expect(uploadValidationError("KARYA_SUBMISSION", file)).toMatch(
      /Jenis berkas tidak didukung/,
    );
  });

  it("names only the formats each purpose actually accepts", () => {
    const submission = uploadValidationError(
      "KARYA_SUBMISSION",
      makeFile("hasil.exe", "application/x-msdownload"),
    );
    expect(submission).toContain("PDF, PNG, JPEG, TXT, atau CSV");
    expect(submission).not.toContain("PDF, PNG, atau JPEG");

    const proof = uploadValidationError(
      "KARYA_PAYMENT_PROOF",
      makeFile("bukti.gif", "image/gif"),
    );
    expect(proof).toContain("PDF, PNG, atau JPEG");
    expect(proof).not.toContain("TXT");
  });

  it("rejects files over the per-purpose size cap", () => {
    const bigSubmission = makeFile("hasil.pdf", "application/pdf", 10_485_761);
    expect(
      uploadValidationError("KARYA_SUBMISSION", bigSubmission),
    ).toMatch(/melebihi batas 10 MiB/);

    const bigProof = makeFile("bukti.png", "image/png", 5_242_881);
    expect(uploadValidationError("KARYA_PAYMENT_PROOF", bigProof)).toMatch(
      /melebihi batas 5 MiB/,
    );
  });

  it("rejects empty files and accepts allowed types", () => {
    expect(
      uploadValidationError("KARYA_SUBMISSION", makeFile("kosong.txt", "text/plain", 0)),
    ).toMatch(/Berkas kosong/);
    expect(
      uploadValidationError("KARYA_SUBMISSION", makeFile("hasil.pdf", "application/pdf")),
    ).toBeNull();
    expect(
      uploadValidationError("KARYA_PAYMENT_PROOF", makeFile("bukti.jpg", "image/jpeg")),
    ).toBeNull();
  });
});

describe("signAndUpload", () => {
  it("signs, PUTs the file to the signed URL, and returns only the objectKey", async () => {
    const calls: Array<{ url: string; method: string; headers: Headers }> = [];
    let signBody: Record<string, unknown> | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        calls.push({ url, method, headers: new Headers(init?.headers) });
        if (url.endsWith("/uploads/sign")) {
          signBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
          return jsonResponse(
            {
              data: {
                objectKey: "karya/assignments/a/submissions/hasil.pdf",
                uploadUrl: "https://storage.example/object/upload/sign/x?token=t",
                token: "t",
                expiresInSeconds: 120,
                maxBytes: 10_485_760,
              },
            },
            201,
          );
        }
        if (url.startsWith("https://storage.example/")) {
          return new Response(null, { status: 200 });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    const file = makeFile("hasil.pdf", "application/pdf");
    const uploaded = await signAndUpload("KARYA_SUBMISSION", ASSIGNMENT_ID, file);

    expect(uploaded).toEqual({
      objectKey: "karya/assignments/a/submissions/hasil.pdf",
      mime: "application/pdf",
      sizeBytes: file.size,
    });

    const sign = calls.find((call) => call.url.endsWith("/uploads/sign"));
    expect(sign?.method).toBe("POST");
    expect(signBody).toMatchObject({
      purpose: "KARYA_SUBMISSION",
      assignmentId: ASSIGNMENT_ID,
      fileName: "hasil.pdf",
      mime: "application/pdf",
      sizeBytes: file.size,
    });

    const put = calls.find((call) => call.url.startsWith("https://storage.example/"));
    expect(put?.method).toBe("PUT");
    expect(put?.headers.get("Content-Type")).toBe("application/pdf");
  });

  it("never calls the sign endpoint when the client rejects the file", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    await expect(
      signAndUpload(
        "KARYA_PAYMENT_PROOF",
        ASSIGNMENT_ID,
        makeFile("bukti.gif", "image/gif"),
      ),
    ).rejects.toThrow(/Jenis berkas tidak didukung/);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("fails loudly when the storage PUT is rejected", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/uploads/sign")) {
          return jsonResponse(
            {
              data: {
                objectKey: "key",
                uploadUrl: "https://storage.example/object/upload/sign/x",
                token: "t",
                expiresInSeconds: 120,
                maxBytes: 10_485_760,
              },
            },
            201,
          );
        }
        return new Response(null, { status: 500 });
      }),
    );

    await expect(
      signAndUpload("KARYA_SUBMISSION", ASSIGNMENT_ID, makeFile("a.txt", "text/plain")),
    ).rejects.toThrow(/Unggahan berkas gagal/);
  });
});

describe("getSignedDownloadUrl", () => {
  it("posts the assignment and object key and returns the signed URL", async () => {
    let body: Record<string, unknown> | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        expect(String(input)).toContain("/uploads/sign-download");
        body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        return jsonResponse({
          data: {
            objectKey: "karya/assignments/a/submissions/hasil.pdf",
            downloadUrl: "https://storage.example/download?token=d",
            expiresInSeconds: 300,
          },
        });
      }),
    );

    const url = await getSignedDownloadUrl(
      ASSIGNMENT_ID,
      "karya/assignments/a/submissions/hasil.pdf",
    );
    expect(url).toBe("https://storage.example/download?token=d");
    expect(body).toMatchObject({
      assignmentId: ASSIGNMENT_ID,
      objectKey: "karya/assignments/a/submissions/hasil.pdf",
    });
  });
});
