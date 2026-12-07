import { describe, expect, it } from "vitest";
import {
  CONSENT_PURPOSES,
  PSEUDONYM_MAX,
  PSEUDONYM_MIN,
  REQUIRED_CONSENT_PURPOSES,
  bootstrapProfileSchema,
  loginSchema,
  profileSchema,
  recordConsentSchema,
  registerSchema,
} from "./schema";

const validRegister = {
  pseudonym: "langit_biru",
  email: "user@example.com",
  password: "rahasia123",
  passwordConfirm: "rahasia123",
  isAdult: true,
};

describe("registerSchema", () => {
  it("accepts a complete registration", () => {
    expect(registerSchema.safeParse(validRegister).success).toBe(true);
  });

  it("requires adult confirmation", () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      isAdult: false,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["isAdult"]);
    }
  });

  it("rejects mismatched password confirmation", () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      passwordConfirm: "beda123456",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["passwordConfirm"]);
    }
  });

  it("rejects pseudonyms with spaces or symbols", () => {
    expect(
      registerSchema.safeParse({ ...validRegister, pseudonym: "dua kata" })
        .success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ ...validRegister, pseudonym: "a".repeat(PSEUDONYM_MIN - 1) })
        .success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ ...validRegister, pseudonym: "a".repeat(PSEUDONYM_MAX + 1) })
        .success,
    ).toBe(false);
  });

  it("rejects malformed email", () => {
    expect(
      registerSchema.safeParse({ ...validRegister, email: "bukan-email" })
        .success,
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires a non-empty password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(
      false,
    );
  });
});

describe("bootstrapProfileSchema", () => {
  it("accepts valid pseudonym, IANA timezone, and adult confirmation", () => {
    expect(
      bootstrapProfileSchema.safeParse({
        pseudonym: "langit",
        timezone: "Asia/Jakarta",
        adultConsent: true,
      }).success,
    ).toBe(true);
  });

  it("requires adult confirmation", () => {
    expect(
      bootstrapProfileSchema.safeParse({
        pseudonym: "langit",
        timezone: "Asia/Jakarta",
        adultConsent: false,
      }).success,
    ).toBe(false);
  });

  it("accepts multi-segment and UTC zones the backend Intl check allows", () => {
    for (const timezone of [
      "America/Argentina/Buenos_Aires",
      "Etc/GMT+7",
      "UTC",
    ]) {
      expect(
        bootstrapProfileSchema.safeParse({
          pseudonym: "langit",
          timezone,
          adultConsent: true,
        }).success,
        timezone,
      ).toBe(true);
    }
  });

  it("rejects a timezone that is not IANA-shaped", () => {
    for (const timezone of ["WIB", "Not A Zone", "Asia"]) {
      expect(
        bootstrapProfileSchema.safeParse({
          pseudonym: "langit",
          timezone,
          adultConsent: true,
        }).success,
        timezone,
      ).toBe(false);
    }
  });
});

describe("profileSchema", () => {
  it("accepts an IANA timezone", () => {
    expect(
      profileSchema.safeParse({ pseudonym: "langit", timezone: "Asia/Jakarta" })
        .success,
    ).toBe(true);
  });

  it("rejects a non-IANA timezone string", () => {
    expect(
      profileSchema.safeParse({ pseudonym: "langit", timezone: "WIB" }).success,
    ).toBe(false);
  });
});

describe("consent purposes", () => {
  it("tracks unique purposes", () => {
    const purposes = CONSENT_PURPOSES.map((item) => item.purpose);
    expect(new Set(purposes).size).toBe(purposes.length);
  });

  it("matches the backend enum from D-017 exactly", () => {
    expect(CONSENT_PURPOSES.map((item) => item.purpose)).toEqual([
      "terms",
      "privacy",
      "screening",
      "intervention",
      "partner_summary",
      "notifications",
    ]);
  });

  it("requires terms and privacy before other features unlock", () => {
    expect(REQUIRED_CONSENT_PURPOSES).toEqual(["terms", "privacy"]);
  });

  it("rejects a consent payload without a client UUID", () => {
    expect(
      recordConsentSchema.safeParse({
        purpose: "terms",
        version: "v1",
        granted: true,
      }).success,
    ).toBe(false);
  });
});