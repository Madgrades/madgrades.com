import { describe, expect, it } from "vitest";
import { uptimeFromResponse, uptimeTone } from "./uptime.ts";

describe("uptime", () => {
  it("reads the week's percentage and colors it as v1 did", () => {
    const up = uptimeFromResponse({
      monitors: [{ status: 2, custom_uptime_ranges: "99.987" }],
    });
    expect(up).toEqual({ kind: "up", percent: 99.987 });
    expect(uptimeTone(up)).toBe("green");
    expect(uptimeTone({ kind: "up", percent: 97 })).toBe("yellow");
    expect(uptimeTone({ kind: "up", percent: 80 })).toBe("orange");
    expect(uptimeTone({ kind: "up", percent: 50 })).toBe("red");
  });

  it("reports down, unstable and unknown monitors", () => {
    expect(uptimeFromResponse({ monitors: [{ status: 9 }] })).toEqual({
      kind: "down",
    });
    expect(uptimeFromResponse({ monitors: [{ status: 8 }] })).toEqual({
      kind: "unstable",
    });
    expect(uptimeFromResponse({ stat: "fail" })).toEqual({ kind: "unknown" });
  });
});
