import { describe, expect, it } from "vitest";
import { gpaAxis, lineRuns, monotonePath, xOf } from "./gpa-scale.ts";

describe("gpaAxis", () => {
  it("runs from 2 to 4 like today's chart", () => {
    expect(gpaAxis([2.7, 3.6])).toEqual({
      min: 2,
      max: 4,
      ticks: [2, 2.5, 3, 3.5, 4],
    });
  });

  it("extends down for a low GPA", () => {
    expect(gpaAxis([1.7]).min).toBe(1.5);
  });
});

describe("lineRuns", () => {
  it("splits the line at terms without grades", () => {
    const runs = lineRuns([
      { kind: "value", value: 3 },
      { kind: "value", value: 3.2 },
      { kind: "gap" },
      { kind: "value", value: 2.9 },
    ]);
    expect(runs.map((run) => run.map((p) => p.value))).toEqual([
      [3, 3.2],
      [2.9],
    ]);
    expect(runs[1]?.[0]?.x).toBe(1);
  });

  it("centers a single point", () => {
    expect(xOf(0, 1)).toBe(0.5);
  });
});

describe("monotonePath", () => {
  it("draws one point as a move and two as a straight line", () => {
    expect(monotonePath([{ x: 5, y: 1 }])).toBe("M5,1");
    expect(
      monotonePath([
        { x: 0, y: 1 },
        { x: 10, y: 2 },
      ]),
    ).toBe("M0,1 L10,2");
  });

  it("curves through every point without overshooting a peak", () => {
    const path = monotonePath([
      { x: 0, y: 10 },
      { x: 10, y: 0 },
      { x: 20, y: 10 },
      { x: 30, y: 10 },
    ]);
    const numbers = path.match(/-?[\d.]+/g)?.map(Number) ?? [];
    // Every y, control points included, stays within the data's 0 to 10.
    const ys = numbers.filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(10);
    expect(path).toMatch(/^M0,10 C/);
    expect(path.endsWith(" 30,10")).toBe(true);
    // Flat between equal values, as d3's monotone curve is.
    expect(path).toContain(
      "C23.333333333333332,10 26.666666666666668,10 30,10",
    );
  });
});
