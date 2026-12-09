import { describe, expect, it } from "vitest";
import { analytics } from "./analytics.ts";

describe("analytics", () => {
  it("uses gtag.js with a GA4 property, vitals from a fifth of page views", () => {
    expect(analytics("gtag", "G-TEST")).toEqual({
      kind: "gtag",
      ga4Id: "G-TEST",
      vitalsSample: 0.2,
    });
  });

  it("takes WEB_VITALS_SAMPLE when set, including 0", () => {
    expect(analytics("gtag", "G-TEST", 0.5)).toEqual({
      kind: "gtag",
      ga4Id: "G-TEST",
      vitalsSample: 0.5,
    });
    expect(analytics("gtag", "G-TEST", 0)).toEqual({
      kind: "gtag",
      ga4Id: "G-TEST",
      vitalsSample: 0,
    });
  });

  it("is off for gtag without a GA4 property", () => {
    expect(analytics("gtag", undefined)).toEqual({ kind: "off" });
    expect(analytics("gtag", "")).toEqual({ kind: "off" });
  });

  it("is off when ANALYTICS is off, even with a GA4 property", () => {
    expect(analytics("off", "G-TEST")).toEqual({ kind: "off" });
  });
});
