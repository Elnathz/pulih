import { describe, expect, it } from "vitest";
import {
  articleEditable,
  articlePublishable,
  articleStatusLabel,
  articleTextHasUnsupportedMarkup,
  excerpt,
  fundingStatusLabel,
  isValidSlug,
  jobStatusLabel,
  karyaReasonLabel,
  partnerStatusLabel,
} from "./constants";

describe("admin constants", () => {
  it("only treats DRAFT and REVISION_REQUIRED as editable", () => {
    expect(articleEditable("DRAFT")).toBe(true);
    expect(articleEditable("REVISION_REQUIRED")).toBe(true);
    expect(articleEditable("PENDING_REVIEW")).toBe(false);
    expect(articleEditable("PUBLISHED")).toBe(false);
  });

  it("blocks publishing until sources exist and clinical review is done", () => {
    expect(
      articlePublishable({
        status: "PENDING_REVIEW",
        requiresClinicalReview: false,
        sources: [{ title: "a" }],
      }),
    ).toBe(true);
    expect(
      articlePublishable({
        status: "PENDING_REVIEW",
        requiresClinicalReview: true,
        sources: [{ title: "a" }],
      }),
    ).toBe(false);
    expect(
      articlePublishable({
        status: "PENDING_REVIEW",
        requiresClinicalReview: false,
        sources: [],
      }),
    ).toBe(false);
    expect(
      articlePublishable({
        status: "DRAFT",
        requiresClinicalReview: false,
        sources: [{ title: "a" }],
      }),
    ).toBe(false);
  });

  it("validates slugs and rejects article markup", () => {
    expect(isValidSlug("mengenal-jeda")).toBe(true);
    expect(isValidSlug("Mengenal Jeda")).toBe(false);
    expect(isValidSlug("a--b")).toBe(false);
    expect(articleTextHasUnsupportedMarkup("aman saja")).toBe(false);
    expect(articleTextHasUnsupportedMarkup("klik https://contoh.org")).toBe(true);
    expect(articleTextHasUnsupportedMarkup("<b>tebal</b>")).toBe(true);
  });

  it("maps status and reason codes to Indonesian labels", () => {
    expect(partnerStatusLabel("VERIFIED")).toBe("Terverifikasi");
    expect(jobStatusLabel("REVIEW")).toBe("Menunggu tinjauan");
    expect(fundingStatusLabel("SANDBOX_FUNDED")).toBe("Tanpa pembayaran nyata");
    expect(articleStatusLabel("PENDING_REVIEW")).toBe("Menunggu tinjauan");
    expect(karyaReasonLabel("FUNDING_VERIFIED")).toBe("Pendanaan terverifikasi");
    expect(karyaReasonLabel(null)).toBe("—");
  });

  it("collapses and caps long text", () => {
    expect(excerpt("  satu\n\ndua  ")).toBe("satu dua");
    expect(excerpt("abcdef", 3)).toBe("abc…");
  });
});