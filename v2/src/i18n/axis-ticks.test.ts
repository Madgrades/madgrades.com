import { describe, expect, it } from "vitest";
import { formatAxisTicks } from "./axis-ticks.ts";

describe("formatAxisTicks", () => {
  it("writes whole ticks without decimals", () => {
    expect(formatAxisTicks([0, 1, 2, 3, 4], "en")).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
    ]);
  });

  it("gives every tick one decimal when any has one", () => {
    expect(formatAxisTicks([2.5, 3, 3.5], "en")).toEqual(["2.5", "3.0", "3.5"]);
    expect(formatAxisTicks([2.5, 3, 3.5], "es")).toEqual(["2,5", "3,0", "3,5"]);
  });
});
