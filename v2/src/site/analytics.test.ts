import { describe, expect, it } from "vitest";
import { analytics } from "./analytics.ts";

describe("analytics", () => {
  it("uses gtag.js with a GA4 property, as before", () => {
    expect(analytics("gtag", "G-TEST")).toEqual({
      kind: "gtag",
      ga4Id: "G-TEST",
      vitalsSample: 1,
    });
  });

  it("is off for gtag without a GA4 property", () => {
    expect(analytics("gtag", undefined)).toEqual({ kind: "off" });
    expect(analytics("gtag", "")).toEqual({ kind: "off" });
  });

  it("uses Zaraz whether or not GA4_ID is set, since Zaraz holds the property", () => {
    expect(analytics("zaraz", undefined)).toEqual({
      kind: "zaraz",
      vitalsSample: 0.2,
    });
    expect(analytics("zaraz", "G-TEST")).toEqual({
      kind: "zaraz",
      vitalsSample: 0.2,
    });
  });

  it("samples web vitals as WEB_VITALS_SAMPLE says, 0 included", () => {
    expect(analytics("zaraz", undefined, 0.5)).toEqual({
      kind: "zaraz",
      vitalsSample: 0.5,
    });
    expect(analytics("zaraz", undefined, 0)).toEqual({
      kind: "zaraz",
      vitalsSample: 0,
    });
    expect(analytics("gtag", "G-TEST", 0.1)).toEqual({
      kind: "gtag",
      ga4Id: "G-TEST",
      vitalsSample: 0.1,
    });
  });

  it("is off when turned off, even with a GA4 property", () => {
    expect(analytics("off", "G-TEST")).toEqual({ kind: "off" });
  });
});
