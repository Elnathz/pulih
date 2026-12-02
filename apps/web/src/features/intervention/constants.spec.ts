import { describe, expect, it } from "vitest";
import {
  INTERVENTION_TRIGGER_OPTIONS,
  computeHighDistress,
  getStaticFallbackTemplate,
  optionRequiresLogin,
} from "./constants";

describe("intervention constants & static fallback", () => {
  it("provides static non-clinical fallback templates for every trigger", () => {
    for (const option of INTERVENTION_TRIGGER_OPTIONS) {
      const template = getStaticFallbackTemplate(option.code, null);
      expect(template.isFallback).toBe(true);
      expect(template.triggerCode).toBe(option.code);
      expect(template.guidanceScope).toBe("NON_CLINICAL_SELF_HELP");
      expect(template.clinicalReviewed).toBe(false);
      expect(template.showKaryaOption).toBe(false);
      expect(template.steps.length).toBeGreaterThan(0);
      expect(template.supportOptions.length).toBeGreaterThan(0);
      expect(template.crisisReferral.helpRoute).toBe("/bantuan");
    }
  });

  it("evaluates high distress deterministically at threshold >= 8", () => {
    expect(computeHighDistress({ beforeLevel: 7, afterLevel: null })).toBe(false);
    expect(computeHighDistress({ beforeLevel: 8, afterLevel: null })).toBe(true);
    expect(computeHighDistress({ beforeLevel: 3, afterLevel: 9 })).toBe(true);
    expect(computeHighDistress({ beforeLevel: 9, afterLevel: 5 })).toBe(false);
  });

  it("marks protected workspace support routes as requiring login", () => {
    expect(optionRequiresLogin("/keuangan")).toBe(true);
    expect(optionRequiresLogin("/cerita")).toBe(true);
    expect(optionRequiresLogin("/karya")).toBe(true);
    expect(optionRequiresLogin("/bantuan")).toBe(false);
    expect(optionRequiresLogin("/edukasi")).toBe(false);
  });
});
