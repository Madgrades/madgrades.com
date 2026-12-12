import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { CourseTrend } from "../../domain/course/gpa-trend.ts";
import type { GradeCounts } from "../../domain/grades/grades.ts";
import { termFromCode, type Term } from "../../domain/terms/term.ts";
import GpaTrendCaption from "./gpa-trend-caption.astro";
import GpaTrendFootnote from "./gpa-trend-footnote.astro";

const term = (code: number): Term => {
  const found = termFromCode(code);
  if (found === undefined) {
    throw new Error(`bad code ${String(code)}`);
  }
  return found;
};
const counts = (a: number): GradeCounts => ({
  A: a,
  AB: 0,
  B: 100 - a,
  BC: 0,
  C: 0,
  D: 0,
  F: 0,
});
const trend: CourseTrend = {
  line: { first: term(972), last: term(1264), start: 2.5, end: 3.4, fit: 0.8 },
  early: { firstYear: 1996, lastYear: 1998, gpa: 2.71, grades: 900 },
  late: { firstYear: 2024, lastYear: 2026, gpa: 3.22, grades: 900 },
  campus: {
    early: {
      firstYear: 1996,
      lastYear: 1998,
      terms: [972, 974, 982, 984, 992].map(term),
      counts: counts(0),
    },
    late: {
      firstYear: 2024,
      lastYear: 2026,
      terms: [1252, 1254, 1262, 1264].map(term),
      counts: counts(35),
    },
  },
};
const campusOf = (with_: CourseTrend) => {
  if (with_.campus === undefined) {
    throw new Error("no campus");
  }
  return with_.campus;
};
const footnote = { href: "#sources-campus", mark: "‡" } as const;

describe("GpaTrendCaption", () => {
  it("reads the averages and links the campus figure to its footnote", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaTrendCaption, {
      props: { trend, pandemicKey: true, campusFootnote: footnote },
    });
    expect(html).toContain(
      "Average GPA went from about 2.7 (1996 to 1998) to about 3.2 (2024 to 2026).",
    );
    expect(html).toContain(
      "Across all UW courses it rose about 0.35 in that time.<sup",
    );
    expect(html).toMatch(
      /<a class="gpa-trend-footnote" href="#sources-campus"[^>]*>‡<\/a>/,
    );
    expect(html).toContain("COVID-19 semesters");
  });
});

describe("GpaTrendFootnote", () => {
  it("shows both ends' campus GPA as MathML and cites every term's report", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaTrendFootnote, {
      props: { campus: campusOf(trend), footnote },
    });
    expect(html).toMatch(/<section id="sources-campus"[^>]*data-footnote/);
    expect(html).toMatch(/data-footnote-mark[^>]*>‡</);
    expect(html).toContain("All UW courses (1996 to 1998 and 2024 to 2026)");
    expect(html.match(/<math /g)).toHaveLength(2);
    expect(html).toMatch(/class="math-result">3\.00</);
    expect(html).toMatch(/class="math-result">3\.35</);
    // Nine whole-term reports, newest first.
    expect(html).toContain("grade reports (9)");
    expect(html.indexOf("Spring 2026")).toBeLessThan(html.indexOf("Fall 1996"));
    expect(html).toContain("/sources/pdf/1264.pdf");
  });
});
