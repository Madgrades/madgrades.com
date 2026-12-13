import { describe, expect, it } from "vitest";
import type { GpaPoint } from "../../../domain/course/course-view.ts";
import {
  noGrades,
  type GradeCounts,
  type Grades,
} from "../../../domain/grades/grades.ts";
import { termFromCode, type Term } from "../../../domain/terms/term.ts";
import { loadCourseTrend } from "./load-course-trend.ts";

const term = (code: number): Term => {
  const found = termFromCode(code);
  if (found === undefined) {
    throw new Error(`bad code ${String(code)}`);
  }
  return found;
};
/** 100 students, `a` tenths of them with an A and the rest a B. */
const counts = (a: number): GradeCounts => ({
  A: a * 10,
  AB: 0,
  B: (10 - a) * 10,
  BC: 0,
  C: 0,
  D: 0,
  F: 0,
});
// Fall 2000 to Spring 2008, one more A each term: a steady rise.
const codes = Array.from(
  { length: 16 },
  (_, i) => 1012 + Math.floor(i / 2) * 10 + (i % 2) * 2,
);
const rising: GpaPoint[] = codes.map((code, i) => ({
  kind: "graded",
  term: term(code),
  counts: counts(Math.min(10, Math.floor(i / 2))),
}));

const campus = (grades: (code: number) => Grades) => {
  const asked: number[] = [];
  return {
    asked,
    api: {
      termGrades: (code: number) => {
        asked.push(code);
        return Promise.resolve(grades(code));
      },
    },
  };
};

describe("loadCourseTrend", () => {
  it("averages the course and the campus over the same first and last years", async () => {
    const { api, asked } = campus((code) => ({
      kind: "graded",
      counts: counts(code < 1050 ? 4 : 6),
    }));
    const trend = await loadCourseTrend(api, rising);
    expect(trend?.line.first.label).toBe("Fall 2000");
    expect(trend?.line.last.label).toBe("Spring 2008");
    // Fall 2000 to Fall 2002 (A's 0, 0, 1, 1, 2 tenths), and Spring 2006 to
    // Spring 2008.
    expect(trend?.early).toEqual({
      firstYear: 2000,
      lastYear: 2002,
      gpa: 3.08,
      grades: 500,
    });
    expect(trend?.late.firstYear).toBe(2006);
    expect(trend?.late.lastYear).toBe(2008);
    expect(trend?.campus?.early.terms.map((t) => t.code)).toEqual([
      1012, 1014, 1022, 1024, 1032,
    ]);
    expect(trend?.campus?.early.counts.A).toBe(200);
    expect(trend?.campus?.late.counts.A).toBe(300);
    // Only the caption's years are asked for.
    expect(asked).toEqual([
      1012, 1014, 1022, 1024, 1032, 1064, 1072, 1074, 1082, 1084,
    ]);
  });

  it("asks nothing of the campus for a course that doesn't qualify", async () => {
    const { api, asked } = campus(() => noGrades);
    expect(await loadCourseTrend(api, rising.slice(0, 6))).toBeUndefined();
    expect(asked).toEqual([]);
  });

  it("keeps the course line when campus grades are missing", async () => {
    const { api } = campus(() => noGrades);
    const trend = await loadCourseTrend(api, rising);
    expect(trend?.line).toBeDefined();
    expect(trend?.campus).toBeUndefined();
  });
});
