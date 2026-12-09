import { describe, expect, it } from "vitest";
import { axisMax, axisTicks } from "./grade-axis.ts";

describe("axisMax", () => {
  it.each([
    [0.311, 40],
    [0.34, 40],
    [0.35, 50],
    [0.38, 50],
    [0.5, 60],
    [0.87, 100],
    [1, 100],
    [0.02, 10],
    [0, 10],
  ])("puts a %d tallest bar under %d", (share, max) => {
    expect(axisMax(share)).toBe(max);
  });
});

describe("axisTicks", () => {
  it("ticks every 10 up to the top", () => {
    expect(axisTicks(40)).toEqual([0, 10, 20, 30, 40]);
  });
});
