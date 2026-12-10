import { gradesFromCounts, noGrades } from "../grades/grades.ts";
import type { Term } from "../terms/term.ts";
import {
  levelOf,
  mostCommonGrade,
  offeringOf,
  roughly,
} from "./course-cues.ts";

const term = (season: Term["season"], year: number): Term => ({
  code: 0,
  season,
  year,
  label: `${season} ${String(year)}`,
});

describe("offeringOf", () => {
  it("calls fall and spring most years every term, summers or not", () => {
    expect(
      offeringOf([
        term("spring", 2024),
        term("fall", 2024),
        term("spring", 2025),
        term("fall", 2025),
      ]),
    ).toBe("every-term");
  });

  it("names the one regular season", () => {
    expect(offeringOf([term("fall", 2024), term("fall", 2025)])).toBe("fall");
    expect(offeringOf([term("spring", 2025), term("spring", 2026)])).toBe(
      "spring",
    );
    expect(offeringOf([term("summer", 2025), term("summer", 2026)])).toBe(
      "summer",
    );
  });

  it("calls anything less regular or mixed occasional, and nothing recent nothing", () => {
    expect(offeringOf([term("fall", 2024), term("spring", 2026)])).toBe(
      "occasionally",
    );
    expect(
      offeringOf([
        term("fall", 2024),
        term("fall", 2025),
        term("spring", 2026),
      ]),
    ).toBe("occasionally");
    expect(
      offeringOf([
        term("spring", 2024),
        term("spring", 2025),
        term("fall", 2025),
      ]),
    ).toBe("occasionally");
    expect(
      offeringOf([
        term("summer", 2024),
        term("summer", 2025),
        term("fall", 2025),
      ]),
    ).toBe("occasionally");
    expect(offeringOf([])).toBeUndefined();
  });
});

describe("levelOf", () => {
  it("takes the hundreds of the course number", () => {
    expect(levelOf("COMP SCI 577")).toBe(500);
    expect(levelOf("MATH 96")).toBe(0);
    expect(levelOf("E C E 252")).toBe(200);
    expect(levelOf("NO NUMBER")).toBeUndefined();
  });
});

describe("mostCommonGrade", () => {
  it("finds the biggest bar, the better grade on a tie", () => {
    const counts = { A: 10, AB: 30, B: 30, BC: 5, C: 1, D: 0, F: 0 };
    expect(mostCommonGrade(gradesFromCounts(counts))).toBe("AB");
    expect(mostCommonGrade(noGrades)).toBeUndefined();
  });
});

describe("roughly", () => {
  it("keeps 2 significant figures", () => {
    expect(roughly(2437)).toBe(2400);
    expect(roughly(812.3)).toBe(810);
    expect(roughly(47.6)).toBe(48);
    expect(roughly(3.2)).toBe(3);
    expect(roughly(0)).toBe(0);
  });
});
