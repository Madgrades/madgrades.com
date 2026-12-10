import { describe, expect, it } from "vitest";
import type { Term } from "../../domain/terms/term.ts";
import { classifyTermStatus, loadTermsIndex } from "./load-terms-index.ts";

const sampleTerms = new Map<number, Term>([
  [972, { code: 972, season: "fall", year: 1996, label: "Fall 1996" }],
  [974, { code: 974, season: "spring", year: 1997, label: "Spring 1997" }],
  [1206, { code: 1206, season: "summer", year: 2020, label: "Summer 2020" }],
  [1262, { code: 1262, season: "fall", year: 2025, label: "Fall 2025" }],
  [1264, { code: 1264, season: "spring", year: 2026, label: "Spring 2026" }],
  [1266, { code: 1266, season: "summer", year: 2026, label: "Summer 2026" }],
  [1272, { code: 1272, season: "fall", year: 2026, label: "Fall 2026" }],
]);

describe("classifyTermStatus", () => {
  it("classifies fall and spring terms by newestGradedCode", () => {
    expect(
      classifyTermStatus(
        { code: 1264, season: "spring", year: 2026, label: "Spring 2026" },
        1264,
      ),
    ).toBe("graded");
    expect(
      classifyTermStatus(
        { code: 1272, season: "fall", year: 2026, label: "Fall 2026" },
        1264,
      ),
    ).toBe("upcoming");
    expect(
      classifyTermStatus(
        { code: 1264, season: "spring", year: 2026, label: "Spring 2026" },
        undefined,
      ),
    ).toBe("upcoming");
  });

  it("always classifies summer terms as directory-only regardless of date", () => {
    expect(
      classifyTermStatus(
        { code: 1206, season: "summer", year: 2020, label: "Summer 2020" },
        1264,
      ),
    ).toBe("directory-only");
    expect(
      classifyTermStatus(
        { code: 1266, season: "summer", year: 2026, label: "Summer 2026" },
        1264,
      ),
    ).toBe("directory-only");
    expect(
      classifyTermStatus(
        { code: 1266, season: "summer", year: 2026, label: "Summer 2026" },
        undefined,
      ),
    ).toBe("directory-only");
  });
});

describe("loadTermsIndex", () => {
  it("separates upcoming terms, marks summer terms directory-only, and groups past terms by academic year newest first", async () => {
    const index = await loadTermsIndex(
      { terms: () => Promise.resolve(sampleTerms) },
      1264,
    );

    expect(index.total).toBe(7);
    expect(index.gradedCount).toBe(4);
    expect(index.firstTerm?.code).toBe(972);
    expect(index.newestGraded?.code).toBe(1264);

    expect(index.upcoming.map((entry) => [entry.slug, entry.status])).toEqual([
      ["fall-2026", "upcoming"],
      ["summer-2026", "directory-only"],
    ]);
    expect(index.upcoming[0]?.href).toBe("/terms/fall-2026");

    expect(index.years.map((group) => group.label)).toEqual([
      "2025-2026",
      "2019-2020",
      "1996-1997",
    ]);
    expect(index.years[0]?.terms.map((entry) => entry.slug)).toEqual([
      "fall-2025",
      "spring-2026",
    ]);
    expect(index.years[1]?.terms.map((entry) => [entry.slug, entry.status])).toEqual([
      ["summer-2020", "directory-only"],
    ]);
    expect(index.years[2]?.terms.map((entry) => entry.slug)).toEqual([
      "fall-1996",
      "spring-1997",
    ]);
    expect(index.decades).toEqual([2020, 2010, 1990]);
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
