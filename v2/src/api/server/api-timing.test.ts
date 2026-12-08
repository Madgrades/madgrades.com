import { describe, expect, it } from "vitest";
import { ApiTiming, serverTiming } from "./api-timing.ts";

/** A clock that reads each of `times` in turn. */
function clock(...times: number[]): () => number {
  return () => {
    const next = times.shift();
    if (next === undefined) {
      throw new Error("the clock ran out");
    }
    return next;
  };
}

describe("ApiTiming", () => {
  it("says none without calls", () => {
    const timing = new ApiTiming();
    expect(timing.cacheStatus).toBe("none");
    expect(serverTiming(2, timing)).toBe(
      'render;dur=2.0, api;dur=0.0;desc="0 calls", api-cache;desc=none',
    );
  });

  it("counts a call whose load never ran as a cache hit", async () => {
    const timing = new ApiTiming(clock(0, 1));
    expect(await timing.record(() => Promise.resolve(7))).toBe(7);
    expect(timing.cacheStatus).toBe("hit");
  });

  it("times parallel calls from the first start to the last end", async () => {
    const timing = new ApiTiming(clock(10, 12, 15, 18));
    await Promise.all([
      timing.record((missed) => {
        missed();
        return Promise.resolve(1);
      }),
      timing.record(() => Promise.resolve(2)),
    ]);
    expect(timing.cacheStatus).toBe("partial");
    expect(timing.calls).toBe(2);
    expect(timing.durationMs).toBe(8);
    expect(serverTiming(9.25, timing)).toBe(
      'render;dur=9.3, api;dur=8.0;desc="2 calls", api-cache;desc=partial',
    );
  });

  it("records a failed call as a miss and passes its error on", async () => {
    const timing = new ApiTiming(clock(0, 3));
    await expect(
      timing.record((missed) => {
        missed();
        return Promise.reject(new Error("down"));
      }),
    ).rejects.toThrow("down");
    expect(timing.cacheStatus).toBe("miss");
    expect(timing.durationMs).toBe(3);
  });
});
