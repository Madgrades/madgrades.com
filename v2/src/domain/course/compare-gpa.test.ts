import type { GradeCounts } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import { alignGpa } from "./compare-gpa.ts";
import type { GpaPoint } from "./course-view.ts";

const term = (code: number, label: string): Term => ({
  code,
  label,
  season: code % 10 === 2 ? "fall" : "spring",
  year: 2000,
});
const allA: GradeCounts = { A: 1, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 0 };
const allF: GradeCounts = { A: 0, AB: 0, B: 0, BC: 0, C: 0, D: 0, F: 1 };
const fall = term(1072, "Fall 2006");
const spring = term(1074, "Spring 2007");
const nextFall = term(1082, "Fall 2007");

describe("alignGpa", () => {
  it("puts both courses on the union of their terms, oldest first", () => {
    const first: GpaPoint[] = [
      { kind: "graded", term: nextFall, counts: allA },
      { kind: "graded", term: fall, counts: allF },
    ];
    const second: GpaPoint[] = [{ kind: "graded", term: spring, counts: allA }];
    expect(alignGpa([first, second])).toEqual({
      terms: [fall, spring, nextFall],
      values: [
        [0, undefined, 4],
        [undefined, 4, undefined],
      ],
      counts: [
        [allF, undefined, allA],
        [undefined, allA, undefined],
      ],
    });
  });

  it("keeps interior ungraded gaps while trimming leading and trailing ungraded terms", () => {
    const points: GpaPoint[] = [
      { kind: "no-grades", term: term(1064, "Spring 2006") },
      { kind: "graded", term: fall, counts: allA },
      { kind: "no-grades", term: spring },
      { kind: "graded", term: nextFall, counts: allF },
      { kind: "no-grades", term: term(1272, "Fall 2026") },
    ];
    expect(alignGpa([points])).toEqual({
      terms: [fall, spring, nextFall],
      values: [[4, undefined, 0]],
      counts: [[allA, undefined, allF]],
    });
  });

  it("returns empty terms when no term has grades", () => {
    const points: GpaPoint[] = [{ kind: "no-grades", term: spring }];
    expect(alignGpa([points])).toEqual({
      terms: [],
      values: [[]],
      counts: [[]],
    });
  });
});
