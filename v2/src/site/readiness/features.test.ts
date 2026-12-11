import { describe, expect, it } from "vitest";
import {
  featureStates,
  missingVariables,
  startupError,
  type FeatureSettings,
} from "./features.ts";

const everything: FeatureSettings = {
  UPTIME_ROBOT_API_KEY: "key",
  ANALYTICS: "gtag",
  GA4_ID: "G-TEST",
  ADSENSE_CLIENT: "ca-pub-1",
  ADSENSE_SEARCH_SLOT: "1",
  MADGRADES_FLAG_KEY: "flag-key",
};

const nothing: FeatureSettings = {
  UPTIME_ROBOT_API_KEY: undefined,
  ANALYTICS: "gtag",
  GA4_ID: undefined,
  ADSENSE_CLIENT: undefined,
  ADSENSE_SEARCH_SLOT: undefined,
  MADGRADES_FLAG_KEY: undefined,
};

describe("features", () => {
  it("are configured when their variables are set", () => {
    expect(featureStates(everything)).toEqual({
      uptime: { kind: "configured" },
      analytics: { kind: "configured" },
      ads: { kind: "configured" },
      flags: { kind: "configured" },
    });
  });

  it("name the variables each one is missing", () => {
    expect(
      featureStates({ ...everything, UPTIME_ROBOT_API_KEY: undefined }),
    ).toEqual({
      uptime: { kind: "missing", variables: ["UPTIME_ROBOT_API_KEY"] },
      analytics: { kind: "configured" },
      ads: { kind: "configured" },
      flags: { kind: "configured" },
    });
    expect(
      featureStates({ ...everything, ADSENSE_SEARCH_SLOT: "" }).ads,
    ).toEqual({ kind: "missing", variables: ["ADSENSE_SEARCH_SLOT"] });
  });

  it("treat analytics turned off on purpose as off, not missing", () => {
    expect(featureStates({ ...nothing, ANALYTICS: "off" }).analytics).toEqual({
      kind: "off",
    });
  });

  it("are optional in dev and required in a beta or production stack", () => {
    expect(missingVariables("dev", nothing)).toEqual([]);
    const all = [
      "UPTIME_ROBOT_API_KEY",
      "GA4_ID",
      "ADSENSE_CLIENT",
      "ADSENSE_SEARCH_SLOT",
      "MADGRADES_FLAG_KEY",
    ];
    expect(missingVariables("beta", nothing)).toEqual(all);
    expect(missingVariables("production", nothing)).toEqual(all);
    expect(missingVariables("production", everything)).toEqual([]);
  });

  it("stop a beta or production server from starting, naming each variable", () => {
    expect(startupError("dev", nothing)).toBeUndefined();
    expect(startupError("production", everything)).toBeUndefined();
    const error = startupError("production", {
      ...everything,
      UPTIME_ROBOT_API_KEY: undefined,
      GA4_ID: "",
    });
    expect(error).toBe(
      "MADGRADES_ENV is production, which needs these variables set: UPTIME_ROBOT_API_KEY, GA4_ID",
    );
  });
});
