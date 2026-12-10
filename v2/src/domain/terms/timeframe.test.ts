import { describe, expect, it } from "vitest";
import {
  applyTimeframeParams,
  explicitUrlTimeframe,
  isScopedTimeframe,
  isTermInBounds,
  parseTermCodeParam,
  parseTimeframePreset,
  resolveTimeframe,
  timeframeAvailability,
  timeframeBounds,
  timeframeQueryParams,
} from "./timeframe.ts";

describe("parseTimeframePreset", () => {
  it("accepts valid presets and rejects invalid values", () => {
    expect(parseTimeframePreset("all")).toBe("all");
    expect(parseTimeframePreset("5y")).toBe("5y");
    expect(parseTimeframePreset("10y")).toBe("10y");
    expect(parseTimeframePreset("3y")).toBeUndefined();
    expect(parseTimeframePreset("")).toBeUndefined();
    expect(parseTimeframePreset(null)).toBeUndefined();
    expect(parseTimeframePreset(undefined)).toBeUndefined();
  });
});

describe("parseTermCodeParam", () => {
  it("accepts 3-to-4 digit positive integers", () => {
    expect(parseTermCodeParam("1264")).toBe(1264);
    expect(parseTermCodeParam("972")).toBe(972);
    expect(parseTermCodeParam(" 1222 ")).toBe(1222);
    expect(parseTermCodeParam("0")).toBeUndefined();
    expect(parseTermCodeParam("-1252")).toBeUndefined();
    expect(parseTermCodeParam("abc")).toBeUndefined();
    expect(parseTermCodeParam("12345")).toBeUndefined();
  });
});

describe("resolveTimeframe", () => {
  it("defaults to all time when neither URL nor cookie is set", () => {
    expect(resolveTimeframe(new URLSearchParams(), undefined)).toEqual({
      timeframe: { kind: "preset", preset: "all" },
      source: "default",
    });
  });

  it("reads the SSR cookie when no explicit URL param is present", () => {
    expect(resolveTimeframe(new URLSearchParams(), "5y")).toEqual({
      timeframe: { kind: "preset", preset: "5y" },
      source: "cookie",
    });
    expect(resolveTimeframe(new URLSearchParams(), "10y")).toEqual({
      timeframe: { kind: "preset", preset: "10y" },
      source: "cookie",
    });
  });

  it("lets explicit ?range override a different cookie", () => {
    expect(
      resolveTimeframe(new URLSearchParams("range=all"), "5y"),
    ).toEqual({
      timeframe: { kind: "preset", preset: "all" },
      source: "url",
    });
    expect(
      resolveTimeframe(new URLSearchParams("range=10y"), "5y"),
    ).toEqual({
      timeframe: { kind: "preset", preset: "10y" },
      source: "url",
    });
  });

  it("lets ?from and ?to override both ?range and cookie and normalizes reversed bounds", () => {
    expect(
      resolveTimeframe(
        new URLSearchParams("from=1254&to=1212&range=5y"),
        "10y",
      ),
    ).toEqual({
      timeframe: { kind: "custom", fromCode: 1212, toCode: 1254 },
      source: "url",
    });
  });

  it("lets explicit ?termCode override the cookie when no ?range or ?from/?to is set", () => {
    expect(
      resolveTimeframe(new URLSearchParams("termCode=1252"), "5y"),
    ).toEqual({
      timeframe: { kind: "preset", preset: "all" },
      source: "url",
    });
  });

  it("ignores malformed URL params and falls back to cookie", () => {
    expect(
      resolveTimeframe(new URLSearchParams("range=invalid&from=bad"), "5y"),
    ).toEqual({
      timeframe: { kind: "preset", preset: "5y" },
      source: "cookie",
    });
  });
});

describe("timeframeBounds", () => {
  it("anchors 5y and 10y windows to the catalog's latest graded term", () => {
    // Spring 2026 = 1264 -> 5 years = Summer 2021 (1216) / Fall 2021 (1222) .. Spring 2026 (1264)
    const fiveY = timeframeBounds({ kind: "preset", preset: "5y" }, 1264);
    expect(fiveY).toEqual({ minCode: 1215, maxCode: 1264 });
    expect(isTermInBounds(1214, fiveY)).toBe(false); // Spring 2021 excluded
    expect(isTermInBounds(1216, fiveY)).toBe(true); // Summer 2021 included
    expect(isTermInBounds(1222, fiveY)).toBe(true); // Fall 2021 included
    expect(isTermInBounds(1264, fiveY)).toBe(true); // Spring 2026 included

    const tenY = timeframeBounds({ kind: "preset", preset: "10y" }, 1264);
    expect(tenY).toEqual({ minCode: 1165, maxCode: 1264 });
    expect(isTermInBounds(1164, tenY)).toBe(false); // Spring 2016 excluded
    expect(isTermInBounds(1172, tenY)).toBe(true); // Fall 2016 included
    expect(isTermInBounds(1264, tenY)).toBe(true);
  });

  it("returns undefined bounds for all-time or missing anchor", () => {
    expect(
      timeframeBounds({ kind: "preset", preset: "all" }, 1264),
    ).toBeUndefined();
    expect(
      timeframeBounds({ kind: "preset", preset: "5y" }, undefined),
    ).toBeUndefined();
  });

  it("uses exact inclusive bounds for custom ranges", () => {
    const custom = timeframeBounds(
      { kind: "custom", fromCode: 1212, toCode: 1244 },
      1264,
    );
    expect(custom).toEqual({ minCode: 1212, maxCode: 1244 });
    expect(isTermInBounds(1206, custom)).toBe(false);
    expect(isTermInBounds(1212, custom)).toBe(true);
    expect(isTermInBounds(1244, custom)).toBe(true);
    expect(isTermInBounds(1252, custom)).toBe(false);
  });
});

describe("isScopedTimeframe and applyTimeframeParams", () => {
  it("distinguishes all-time from scoped timeframes", () => {
    expect(isScopedTimeframe({ kind: "preset", preset: "all" })).toBe(false);
    expect(isScopedTimeframe({ kind: "preset", preset: "5y" })).toBe(true);
    expect(
      isScopedTimeframe({ kind: "custom", fromCode: 1212, toCode: 1244 }),
    ).toBe(true);
  });

  it("serializes and clears conflicting params cleanly", () => {
    const params = new URLSearchParams("instructorId=001&from=1212&to=1244");
    applyTimeframeParams(params, { kind: "preset", preset: "5y" });
    expect(params.toString()).toBe("instructorId=001&range=5y");

    applyTimeframeParams(params, { kind: "preset", preset: "all" });
    expect(params.toString()).toBe("instructorId=001");

    applyTimeframeParams(
      params,
      { kind: "preset", preset: "all" },
      { includeExplicitAll: true },
    );
    expect(params.toString()).toBe("instructorId=001&range=all");

    applyTimeframeParams(params, {
      kind: "custom",
      fromCode: 1222,
      toCode: 1254,
    });
    expect(params.toString()).toBe("instructorId=001&from=1222&to=1254");
  });
});

describe("explicitUrlTimeframe and timeframeQueryParams", () => {
  it("preserves explicit ?range=all even when a non-default cookie is active", () => {
    const params = new URLSearchParams("range=all");
    const resolved = resolveTimeframe(params, "5y");
    expect(explicitUrlTimeframe(params)).toEqual({
      kind: "preset",
      preset: "all",
    });
    expect(timeframeQueryParams(resolved, params)).toEqual({ range: "all" });
  });

  it("preserves explicit ?range=5y and ?from=&to= overrides", () => {
    const presetParams = new URLSearchParams("range=5y");
    expect(
      timeframeQueryParams(resolveTimeframe(presetParams, undefined), presetParams),
    ).toEqual({ range: "5y" });

    const customParams = new URLSearchParams("from=1244&to=1212");
    expect(
      timeframeQueryParams(resolveTimeframe(customParams, "5y"), customParams),
    ).toEqual({ from: "1212", to: "1244" });
  });

  it("omits query params when timeframe comes from cookie, default, or termCode only", () => {
    const bare = new URLSearchParams();
    expect(timeframeQueryParams(resolveTimeframe(bare, "5y"), bare)).toEqual({});
    expect(timeframeQueryParams(resolveTimeframe(bare, undefined), bare)).toEqual(
      {},
    );
    const termOnly = new URLSearchParams("termCode=1252");
    expect(
      timeframeQueryParams(resolveTimeframe(termOnly, "5y"), termOnly),
    ).toEqual({});
  });
});

describe("timeframeAvailability", () => {
  it("reports 5y and 10y availability relative to anchorTermCode", () => {
    // Anchor Spring 2026 (1264): 5y min = 1215, 10y min = 1165.
    expect(timeframeAvailability([1252, 1264], 1264)).toEqual({
      has5y: true,
      has10y: true,
    });
    expect(timeframeAvailability([1182, 1204], 1264)).toEqual({
      has5y: false,
      has10y: true,
    });
    expect(timeframeAvailability([1072, 1152], 1264)).toEqual({
      has5y: false,
      has10y: false,
    });
  });
});
