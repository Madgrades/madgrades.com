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
/** 10 students, `a` of them with an A and the rest a B. */
const counts = (a: number): GradeCounts => ({
  A: a,
  AB: 0,
  B: 10 - a,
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
  it("fits the course and the campus over the same terms", async () => {
    const { api, asked } = campus((code) => ({
      kind: "graded",
      counts: counts(code < 1050 ? 4 : 6),
    }));
    const trend = await loadCourseTrend(api, rising);
    expect(trend?.line.first.label).toBe("Fall 2000");
    expect(trend?.line.last.label).toBe("Spring 2008");
    expect(trend?.campusChange).toBeGreaterThan(0.1);
    expect(asked).toEqual(codes);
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
    expect(trend?.campusChange).toBeUndefined();
  });
});
