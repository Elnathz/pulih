import { describe, expect, it } from "vitest";
import {
  REPORT_EVIDENCE_MAX_BYTES,
  REPORT_EVIDENCE_MAX_ITEMS,
  reportEvidenceValidationError,
} from "./constants";

function makeFile(name: string, type: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("report evidence limits", () => {
  it("accepts PDF, JPEG, and PNG under the cap", () => {
    expect(
      reportEvidenceValidationError(
        makeFile("bukti.pdf", "application/pdf", 1_024),
      ),
    ).toBeNull();
    expect(
      reportEvidenceValidationError(
        makeFile("bukti.jpg", "image/jpeg", 1_024),
      ),
    ).toBeNull();
    expect(
      reportEvidenceValidationError(
        makeFile("bukti.png", "image/png", 1_024),
      ),
    ).toBeNull();
  });

  it("rejects types outside the allowlist and names only the accepted formats", () => {
    const message = reportEvidenceValidationError(
      makeFile("bukti.gif", "image/gif", 1_024),
    );
    expect(message).toMatch(/Jenis berkas tidak didukung/);
    expect(message).toContain("PDF, JPEG, atau PNG");
  });

  it("rejects files over the 5 MiB cap and empty files", () => {
    expect(
      reportEvidenceValidationError(
        makeFile("besar.pdf", "application/pdf", REPORT_EVIDENCE_MAX_BYTES + 1),
      ),
    ).toMatch(/melebihi batas 5 MiB/);
    expect(
      reportEvidenceValidationError(makeFile("kosong.pdf", "application/pdf", 0)),
    ).toMatch(/kosong/);
  });

  it("caps evidence per report at three files, matching the API ArrayMaxSize", () => {
    expect(REPORT_EVIDENCE_MAX_ITEMS).toBe(3);
    expect(REPORT_EVIDENCE_MAX_BYTES).toBe(5_242_880);
  });
});
