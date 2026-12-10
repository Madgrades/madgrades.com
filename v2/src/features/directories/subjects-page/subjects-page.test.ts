import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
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
          directory: {
            total: 2,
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
          directory: {
            total: 2,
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
    expect(html).toContain("Computer Sciences");
    expect(html).toContain("Mathematics");
  });
});
