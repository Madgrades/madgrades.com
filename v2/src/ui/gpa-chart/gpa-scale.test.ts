import { describe, expect, it } from "vitest";
import { gpaAxis, lineRuns, xOf } from "./gpa-scale.ts";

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
