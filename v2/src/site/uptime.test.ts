import { afterEach, describe, expect, it, vi } from "vitest";
import { currentUptime, uptimeFromResponse, uptimeTone } from "./uptime.ts";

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

  it("shows paused and unchecked monitors' percentage, as v1 did", () => {
    expect(
      uptimeFromResponse({
        monitors: [{ status: 0, custom_uptime_ranges: "100.000" }],
      }),
    ).toEqual({ kind: "up", percent: 100 });
    expect(uptimeFromResponse({ monitors: [{ status: 1 }] })).toEqual({
      kind: "unknown",
    });
  });
});

describe("currentUptime", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is unknown without a key, and asks UptimeRobot again soon after a failure", async () => {
    expect(await currentUptime(undefined, 0)).toEqual({ kind: "unknown" });
    const fetch = vi.fn<typeof globalThis.fetch>(() =>
      Promise.reject(new Error("timed out")),
    );
    vi.stubGlobal("fetch", fetch);
    expect(await currentUptime("key", 1_000_000)).toEqual({ kind: "unknown" });
    await currentUptime("key", 1_000_000 + 30_000);
    expect(fetch).toHaveBeenCalledTimes(1);
    fetch.mockResolvedValue(
      Response.json({
        monitors: [{ status: 2, custom_uptime_ranges: "100.000" }],
      }),
    );
    expect(await currentUptime("key", 1_000_000 + 61_000)).toEqual({
      kind: "up",
      percent: 100,
    });
    expect(await currentUptime("key", 1_000_000 + 10 * 60_000)).toEqual({
      kind: "up",
      percent: 100,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
