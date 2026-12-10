import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "../../../domain/grades/grades.ts";
import { selectSpecimens, type HomeSpecimen } from "./select-specimens.ts";

const sampleGrades = gradesFromCounts({
  A: 40,
  AB: 20,
  B: 20,
  BC: 8,
  C: 7,
  D: 3,
  F: 2,
});

const pool: readonly HomeSpecimen[] = [
  {
    kind: "course",
    name: "COMP SCI 300",
    href: "/courses/cs300/programming-ii",
    graded: 18_500,
    grades: sampleGrades,
  },
  {
    kind: "subject",
    name: "Mathematics",
    href: "/subjects/600/mathematics",
    graded: 210_000,
    grades: sampleGrades,
  },
  {
    kind: "subject",
    name: "Chemistry",
    href: "/subjects/224/chemistry",
    graded: 165_000,
    grades: sampleGrades,
  },
  {
    kind: "semester",
    name: "Spring 2026",
    href: "/terms/spring-2026",
    graded: 120_000,
    grades: sampleGrades,
  },
];

describe("selectSpecimens", () => {
  it("places Mathematics first in deterministic mode", () => {
    const ordered = selectSpecimens(pool, { deterministic: true });
    expect(ordered.map((s) => s.name)).toEqual([
      "Mathematics",
      "COMP SCI 300",
      "Chemistry",
      "Spring 2026",
    ]);
  });

  it("shuffles the starting order across entity types when not deterministic", () => {
    const firstNames = new Set<string>();
    const seeds = [0.0, 0.25, 0.5, 0.75, 0.99];
    for (const seed of seeds) {
      const ordered = selectSpecimens(pool, {
        deterministic: false,
        random: () => seed,
      });
      expect(ordered).toHaveLength(pool.length);
      if (ordered[0] !== undefined) {
        firstNames.add(ordered[0].name);
      }
    }
    expect(firstNames.size).toBeGreaterThan(1);
  });

  it("drops ungraded specimens and preserves all graded ones", () => {
    const withUngraded: readonly HomeSpecimen[] = [
      ...pool,
      {
        kind: "semester",
        name: "Fall 2026",
        href: "/terms/fall-2026",
        graded: 0,
        grades: noGrades,
      },
    ];
    const ordered = selectSpecimens(withUngraded, { deterministic: true });
    expect(ordered).toHaveLength(pool.length);
    expect(ordered.some((s) => s.name === "Fall 2026")).toBe(false);
  });
});
