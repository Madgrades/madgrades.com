import { describe, expect, it } from "vitest";
import type { GpaPoint } from "../../domain/course/course-view.ts";
import {
  termReportSource,
  type TermSource,
} from "../../domain/course/term-source.ts";
import { withLocale } from "../../i18n/i18n.ts";
import { sourcesSection } from "./markdown-grades.ts";

const spring = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
} as const;
const fall = {
  code: 1262,
  season: "fall",
  year: 2025,
  label: "Fall 2025",
} as const;
const summer = {
  code: 1266,
  season: "summer",
  year: 2026,
  label: "Summer 2026",
} as const;
const series: GpaPoint[] = [
  {
    kind: "graded",
    term: fall,
    counts: { A: 2, AB: 0, B: 1, BC: 0, C: 0, D: 0, F: 1 },
  },
  {
    kind: "graded",
    term: spring,
    counts: { A: 1, AB: 1, B: 0, BC: 0, C: 0, D: 0, F: 0 },
  },
  { kind: "no-grades", term: summer },
];
const springSource: TermSource = {
  ...termReportSource(1264),
  pdfPageStart: 202,
  pdfPageEnd: 205,
  cleanCsvLineStart: 4335,
  cleanCsvLineEnd: 4360,
  cleanCsvUrl:
    "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L4335-L4360",
};

describe("sourcesSection", () => {
  const markdown = withLocale("en", () =>
    sourcesSection({
      path: "/courses/herh",
      grades: {
        kind: "graded",
        counts: { A: 3, AB: 1, B: 1, BC: 0, C: 0, D: 0, F: 1 },
      },
      series,
      sourceOf: (code) =>
        code === 1264 ? springSource : termReportSource(code),
    }),
  );

  it("gives the weighted GPA formula with its inputs", () => {
    expect(markdown).toContain(
      "- Calculation: (3 × 4.0 + 1 × 3.5 + 1 × 3.0 + 0 × 2.5 + 0 × 2.0 + 0 × 1.0 + 1 × 0) / 6 = 3.083\n",
    );
  });

  it("links the page's own Sources", () => {
    expect(markdown).toContain(
      "- Sources and calculation: https://madgrades.com/courses/herh#sources\n",
    );
  });

  it("lists each summed term, newest first, with its PDF page and CSV rows", () => {
    expect(markdown).toContain(
      "| Spring 2026 | https://madgrades.com/sources/pdf/1264.pdf#page=202 | https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L4335-L4360 |",
    );
    expect(markdown).toContain(
      "| Fall 2025 | https://madgrades.com/sources/pdf/1262.pdf | https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1262.csv |",
    );
    expect(markdown.indexOf("Spring 2026")).toBeLessThan(
      markdown.indexOf("Fall 2025"),
    );
    expect(markdown).not.toContain("Summer 2026");
  });

  it("is empty without grades", () => {
    expect(
      sourcesSection({
        path: "/courses/herh",
        grades: { kind: "none" },
        series: [],
        sourceOf: termReportSource,
      }),
    ).toBe("");
  });
});
