import { describe, expect, it } from "vitest";
import {
  timeframeReturnPath,
  timeframeSwitchHref,
} from "./timeframe-switch.ts";

describe("timeframeSwitchHref", () => {
  it("builds a /timeframe link that strips URL range/from/to/termCode overrides", () => {
    const url = new URL(
      "https://madgrades.com/courses/gxsj?instructorId=001&termCode=1222&range=10y&from=1212&to=1254",
    );
    expect(timeframeSwitchHref("5y", url)).toBe(
      "/timeframe?to=5y&back=%2Fcourses%2Fgxsj%3FinstructorId%3D001",
    );
  });

  it("keeps clean paths without a trailing question mark", () => {
    const url = new URL("https://madgrades.com/courses/gxsj?range=5y");
    expect(timeframeSwitchHref("all", url)).toBe(
      "/timeframe?to=all&back=%2Fcourses%2Fgxsj",
    );
  });
});

describe("timeframeReturnPath", () => {
  it("returns safe same-origin paths and rejects external redirects", () => {
    expect(
      timeframeReturnPath(
        "/courses/gxsj?instructorId=001&termCode=1222&range=5y",
      ),
    ).toBe("/courses/gxsj?instructorId=001");
    expect(timeframeReturnPath("//evil.example/courses")).toBe("/");
    expect(timeframeReturnPath("https://evil.example/courses")).toBe("/");
    expect(timeframeReturnPath(null)).toBe("/");
  });
});
