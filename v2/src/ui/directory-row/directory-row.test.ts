import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import { withLocale } from "../../i18n/i18n.ts";
import DirectoryRow from "./directory-row.astro";

const sampleGrades = gradesFromCounts({
  A: 40,
  AB: 25,
  B: 20,
  BC: 8,
  C: 5,
  D: 1,
  F: 1,
});

describe("DirectoryRow", () => {
  it("renders a subject row with abbreviation, sparkline, count and no GPA", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(DirectoryRow, {
        props: {
          name: "Computer Sciences",
          code: "COMP SCI",
          href: "/subjects/266",
          grades: sampleGrades,
          graded: 238780,
        },
      }),
    );
    expect(html).toContain('href="/subjects/266"');
    expect(html).toContain("COMP SCI");
    expect(html).toContain("Computer Sciences");
    expect(html).toContain("grade-spark");
    expect(html).not.toContain("GPA");
  });

  it("renders an instructor row without a code and omits sparkline when ungraded", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(DirectoryRow, {
        props: {
          name: "MARC RENAULT",
          href: "/instructors/vzghw/marc-renault",
          grades: noGrades,
        },
      }),
    );
    expect(html).toContain('href="/instructors/vzghw/marc-renault"');
    expect(html).toContain("MARC RENAULT");
    expect(html).not.toContain("grade-spark");
    expect(html).not.toContain("GPA");
  });

  it("runs a course code into a wrapping name, keeping its note", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(DirectoryRow, {
        props: {
          name: "Calculus and Analytic Geometry 1",
          code: "MATH 221",
          href: "/courses/abcd/calculus",
          grades: sampleGrades,
          note: "Also listed as E C E 221",
          inlineCode: true,
        },
      }),
    );
    expect(html).toContain("inline-code");
    expect(html).toMatch(
      /class="inline-label[^"]*"[^>]*>\s*<span class="code course-code[^"]*"[^>]*>MATH 221/,
    );
    expect(html).toMatch(/class="name wrap[^"]*"/);
    expect(html).toContain("Also listed as E C E 221");
    expect(html).not.toContain("GPA");
  });
});
