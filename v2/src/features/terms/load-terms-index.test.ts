import { describe, expect, it } from "vitest";
import type { Term } from "../../domain/terms/term.ts";
import { loadTermsIndex } from "./load-terms-index.ts";

const sampleTerms = new Map<number, Term>([
  [972, { code: 972, season: "fall", year: 1996, label: "Fall 1996" }],
  [974, { code: 974, season: "spring", year: 1997, label: "Spring 1997" }],
  [1262, { code: 1262, season: "fall", year: 2025, label: "Fall 2025" }],
  [1264, { code: 1264, season: "spring", year: 2026, label: "Spring 2026" }],
  [1272, { code: 1272, season: "fall", year: 2026, label: "Fall 2026" }],
]);

describe("loadTermsIndex", () => {
  it("separates upcoming ungraded terms and groups graded terms by academic year newest first", async () => {
    const index = await loadTermsIndex(
      { terms: () => Promise.resolve(sampleTerms) },
      1264,
    );

    expect(index.total).toBe(5);
    expect(index.gradedCount).toBe(4);
    expect(index.firstTerm?.code).toBe(972);
    expect(index.newestGraded?.code).toBe(1264);

    expect(index.upcoming.map((entry) => entry.slug)).toEqual(["fall-2026"]);
    expect(index.upcoming[0]?.status).toBe("upcoming");
    expect(index.upcoming[0]?.href).toBe("/terms/fall-2026");

    expect(index.years.map((group) => group.label)).toEqual([
      "2025-2026",
      "1996-1997",
    ]);
    expect(index.years[0]?.terms.map((entry) => entry.slug)).toEqual([
      "fall-2025",
      "spring-2026",
    ]);
    expect(index.years[1]?.terms.map((entry) => entry.slug)).toEqual([
      "fall-1996",
      "spring-1997",
    ]);
    expect(index.decades).toEqual([2020, 1990]);
  });

  it("handles an empty term list gracefully", async () => {
    const index = await loadTermsIndex(
      { terms: () => Promise.resolve(new Map()) },
      undefined,
    );

    expect(index.total).toBe(0);
    expect(index.gradedCount).toBe(0);
    expect(index.upcoming).toEqual([]);
    expect(index.years).toEqual([]);
    expect(index.decades).toEqual([]);
  });
});
