import { describe, expect, it } from "vitest";
import {
  noNonLetterGrades,
  nonLetterEntries,
  nonLetterFromCounts,
  nonLetterTotal,
  sumNonLetterGrades,
  type NonLetterCounts,
} from "./non-letter-grades.ts";

const emptyCounts: NonLetterCounts = {
  S: 0,
  U: 0,
  CR: 0,
  N: 0,
  P: 0,
  I: 0,
  NW: 0,
  NR: 0,
  Other: 0,
};

describe("non-letter grades", () => {
  it("turns all-zero counts into none", () => {
    expect(nonLetterFromCounts(emptyCounts)).toEqual(noNonLetterGrades);
    expect(nonLetterTotal(emptyCounts)).toBe(0);
  });

  it("keeps counts when at least one non-letter grade is present", () => {
    const counts: NonLetterCounts = { ...emptyCounts, S: 12, P: 3 };
    const result = nonLetterFromCounts(counts);
    expect(result).toEqual({ kind: "some", counts });
    expect(nonLetterTotal(counts)).toBe(15);
  });

  it("sums multiple distributions and ignores none or undefined", () => {
    const first = nonLetterFromCounts({ ...emptyCounts, S: 10, I: 2 });
    const second = nonLetterFromCounts({ ...emptyCounts, S: 5, U: 1, NR: 4 });
    const summed = sumNonLetterGrades([
      undefined,
      noNonLetterGrades,
      first,
      second,
    ]);
    expect(summed).toEqual({
      kind: "some",
      counts: { ...emptyCounts, S: 15, U: 1, I: 2, NR: 4 },
    });
    expect(sumNonLetterGrades([undefined, noNonLetterGrades])).toEqual(
      noNonLetterGrades,
    );
  });

  it("returns only non-zero entries in canonical order with share of all grades", () => {
    const counts: NonLetterCounts = {
      ...emptyCounts,
      S: 30,
      U: 10,
      P: 10,
    };
    const mixed = nonLetterEntries(counts, 50);
    expect(mixed).toEqual([
      { grade: "S", count: 30, shareOfAll: 0.3 },
      { grade: "U", count: 10, shareOfAll: 0.1 },
      { grade: "P", count: 10, shareOfAll: 0.1 },
    ]);

    const onlyNonLetter = nonLetterEntries(counts, 0);
    expect(onlyNonLetter).toEqual([
      { grade: "S", count: 30, shareOfAll: 0.6 },
      { grade: "U", count: 10, shareOfAll: 0.2 },
      { grade: "P", count: 10, shareOfAll: 0.2 },
    ]);
  });
});
