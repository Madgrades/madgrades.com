import { describe, expect, it } from "vitest";
import type { FeatureSettings } from "./features.ts";
import { readiness } from "./readiness.ts";

const everything: FeatureSettings = {
  UPTIME_ROBOT_API_KEY: "key",
  ANALYTICS: "gtag",
  GA4_ID: "G-TEST",
  ADSENSE_CLIENT: "ca-pub-1",
  ADSENSE_SEARCH_SLOT: "1",
  MADGRADES_FLAG_KEY: "flag-key",
};

describe("readiness", () => {
  it("is ready when every feature is configured and working", () => {
    expect(
      readiness("production", everything, { kind: "up", percent: 99.9 }),
    ).toEqual({
      ready: true,
      environment: "production",
      features: {
        uptime: "configured",
        analytics: "configured",
        ads: "configured",
        flags: "configured",
      },
      missing: [],
    });
  });

  it("names missing variables, never their values", () => {
    const report = readiness(
      "beta",
      { ...everything, UPTIME_ROBOT_API_KEY: undefined },
      { kind: "unknown" },
    );
    expect(report).toEqual({
      ready: false,
      environment: "beta",
      features: {
        uptime: "missing",
        analytics: "configured",
        ads: "configured",
        flags: "configured",
      },
      missing: ["UPTIME_ROBOT_API_KEY"],
    });
    expect(
      JSON.stringify(readiness("beta", everything, { kind: "up", percent: 1 })),
    ).not.toContain("key");
  });

  it("is degraded when the uptime badge would read Unknown with a key", () => {
    const report = readiness("production", everything, { kind: "unknown" });
    expect(report.ready).toBe(false);
    expect(report.features.uptime).toBe("degraded");
  });

  it("is ready in dev without the feature settings", () => {
    const report = readiness(
      "dev",
      {
        UPTIME_ROBOT_API_KEY: undefined,
        ANALYTICS: "off",
        GA4_ID: undefined,
        ADSENSE_CLIENT: undefined,
        ADSENSE_SEARCH_SLOT: undefined,
        MADGRADES_FLAG_KEY: undefined,
      },
      { kind: "unknown" },
    );
    expect(report).toEqual({
      ready: true,
      environment: "dev",
      features: {
        uptime: "missing",
        analytics: "off",
        ads: "missing",
        flags: "missing",
      },
      missing: [],
    });
  });
});
