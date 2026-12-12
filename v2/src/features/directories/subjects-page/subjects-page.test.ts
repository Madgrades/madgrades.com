import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { termFromCode } from "../../../domain/terms/term.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import SubjectsPage from "./subjects-page.astro";

const sampleGrades = gradesFromCounts({
  A: 40,
  AB: 25,
  B: 20,
  BC: 8,
  C: 5,
  D: 1,
  F: 1,
});

describe("SubjectsPage", () => {
  it("renders subjects grouped A to Z with sparklines and no GPA", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(SubjectsPage, {
        props: {
          sort: "name",
          directory: {
            total: 2,
            sorted: [],
            groups: [
              {
                letter: "C",
                items: [
                  {
                    code: "266",
                    abbreviation: "COMP SCI",
                    name: "Computer Sciences",
                    href: "/subjects/266",
                    graded: 238780,
                    grades: sampleGrades,
                    courseCount: 48,
                    lastTerm: termFromCode(1262),
                  },
                ],
              },
              {
                letter: "M",
                items: [
                  {
                    code: "600",
                    abbreviation: "MATH",
                    name: "Mathematics",
                    href: "/subjects/600",
                    graded: 405078,
                    grades: sampleGrades,
                    courseCount: 120,
                    lastTerm: termFromCode(1262),
                  },
                ],
              },
            ],
          },
        },
      }),
    );
    expect(html).toContain('action="/subjects"');
    expect(html).toContain('href="#letter-C"');
    expect(html).toContain('href="/subjects/266"');
    expect(html).toContain("Computer Sciences");
    expect(html).toContain("grade-spark");
    expect(html).not.toContain("GPA");
  });

  it("applies query server-side as no-JS fallback while keeping all rows in DOM", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(SubjectsPage, {
        props: {
          query: "comp",
          sort: "name",
          directory: {
            total: 2,
            sorted: [],
            groups: [
              {
                letter: "C",
                items: [
                  {
                    code: "266",
                    abbreviation: "COMP SCI",
                    name: "Computer Sciences",
                    href: "/subjects/266",
                    graded: 238780,
                    grades: sampleGrades,
                    courseCount: 48,
                    lastTerm: termFromCode(1262),
                  },
                ],
              },
              {
                letter: "M",
                items: [
                  {
                    code: "600",
                    abbreviation: "MATH",
                    name: "Mathematics",
                    href: "/subjects/600",
                    graded: 405078,
                    grades: sampleGrades,
                    courseCount: 120,
                    lastTerm: termFromCode(1262),
                  },
                ],
              },
            ],
          },
        },
      }),
    );
    expect(html).toContain("1 matching subject");
    expect(html).toContain('value="comp"');
    expect(html).toMatch(/<mark[^>]*>Comp<\/mark>uter Sciences/);
    expect(html).toContain("Mathematics");
  });

  it("lists another sort as one list with no letters, and keeps it in the forms", async () => {
    const math = {
      code: "600",
      abbreviation: "MATH",
      name: "Mathematics",
      href: "/subjects/600",
      graded: 405078,
      grades: sampleGrades,
      courseCount: 120,
      lastTerm: termFromCode(1262),
    };
    const cs = {
      ...math,
      code: "266",
      abbreviation: "COMP SCI",
      name: "Computer Sciences",
      href: "/subjects/266",
      courseCount: 48,
    };
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(SubjectsPage, {
        props: {
          sort: "courses",
          query: "m",
          directory: { total: 2, groups: [], sorted: [math, cs] },
        },
      }),
    );
    expect(html).not.toContain('href="#letter-');
    expect(html).not.toContain("group-letter");
    expect(html.indexOf("Mathematics")).toBeLessThan(
      html.indexOf("Computer Sciences"),
    );
    expect(html).toMatch(/<option value="courses" selected/);
    expect(html).toMatch(/<input type="hidden" name="sort" value="courses"/);
    expect(html).toMatch(/<input type="hidden" name="q" value="m"/);
    expect(html).toContain("120 courses · last taught Fall 2025");
  });
});
