import { describe, expect, it } from "vitest";
import { gpaAxis, lineRuns, xOf, zoomedGpaAxis } from "./gpa-scale.ts";

describe("gpaAxis", () => {
  it("runs from 0 to 4 so discrete bars start honestly at zero", () => {
    expect(gpaAxis()).toEqual({
      min: 0,
      max: 4,
      ticks: [0, 1, 2, 3, 4],
    });
  });
});

describe("zoomedGpaAxis", () => {
  it("snaps tight GPA ranges to 0.5 ticks", () => {
    expect(zoomedGpaAxis([2.85, 3.1, 3.25])).toEqual({
      min: 2.5,
      max: 3.5,
      ticks: [2.5, 3, 3.5],
    });
    expect(zoomedGpaAxis([2.65, undefined, 3.85])).toEqual({
      min: 2.5,
      max: 4,
      ticks: [2.5, 3, 3.5, 4],
    });
  });

  it("expands flat or single-value series to at least a 1.0 span", () => {
    expect(zoomedGpaAxis([3.5])).toEqual({
      min: 3,
      max: 4,
      ticks: [3, 3.5, 4],
    });
    expect(zoomedGpaAxis([4.0, 4.0])).toEqual({
      min: 3,
      max: 4,
      ticks: [3, 3.5, 4],
    });
    expect(zoomedGpaAxis([0.0])).toEqual({
      min: 0,
      max: 1,
      ticks: [0, 0.5, 1],
    });
  });

  it("uses integer ticks when the span exceeds 2.5", () => {
    expect(zoomedGpaAxis([0.8, 3.9])).toEqual({
      min: 0,
      max: 4,
      ticks: [0, 1, 2, 3, 4],
    });
  });

  it("falls back to the full 0 to 4 axis when no values are present", () => {
    expect(zoomedGpaAxis([undefined, undefined])).toEqual({
      min: 0,
      max: 4,
      ticks: [0, 1, 2, 3, 4],
    });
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
