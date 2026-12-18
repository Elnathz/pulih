import { describe, expect, it } from "vitest";
import { safeNotificationHref } from "./constants";

describe("safeNotificationHref", () => {
  it("keeps same-origin paths", () => {
    expect(safeNotificationHref("/notifikasi")).toBe("/notifikasi");
    expect(safeNotificationHref("/karya/saya/abc")).toBe("/karya/saya/abc");
  });

  it("rejects absolute, protocol-relative, and backslash-escaped URLs", () => {
    expect(safeNotificationHref(null)).toBeNull();
    expect(safeNotificationHref("")).toBeNull();
    expect(safeNotificationHref("https://evil.example")).toBeNull();
    expect(safeNotificationHref("javascript:alert(1)")).toBeNull();
    expect(safeNotificationHref("//evil.example")).toBeNull();
    expect(safeNotificationHref("/\\evil.example")).toBeNull();
  });

  it("rejects control characters the URL parser would strip", () => {
    // WHATWG drops tabs/newlines before parsing, so these would resolve to
    // `//evil.example` and leave the app.
    expect(safeNotificationHref("/\t/evil.example")).toBeNull();
    expect(safeNotificationHref("/\n/evil.example")).toBeNull();
    expect(safeNotificationHref("/\r/evil.example")).toBeNull();
    expect(safeNotificationHref("/karya\u0000saya")).toBeNull();
  });
});
