import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import InstructorsPage from "./instructors-page.astro";

const sampleGrades = gradesFromCounts({
  A: 20,
  AB: 10,
  B: 10,
  BC: 5,
  C: 3,
  D: 1,
  F: 1,
});

describe("InstructorsPage", () => {
  it("renders search form, A to Z bar and instructor rows without GPA", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(InstructorsPage, {
        props: {
          query: { query: "", letter: undefined, subjects: [], page: 1 },
          directory: {
            pages: 2,
            subjects: [],
            entries: [
              {
                id: "0006043085",
                code: "vzghw",
                name: "MARC RENAULT",
                href: "/instructors/vzghw/marc-renault",
                graded: 6001,
                grades: sampleGrades,
              },
            ],
          },
        },
      }),
    );
    expect(html).toContain('action="/instructors"');
    expect(html).toContain('href="/instructors?letter=M"');
    expect(html).toContain("Page 1 of 2");
    expect(html).toContain("MARC RENAULT");
    expect(html).toContain("grade-spark");
    expect(html).not.toContain("GPA");
  });

  it("renders letter count subtitle when a letter is selected", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(InstructorsPage, {
        props: {
          query: { query: "", letter: "M", subjects: [], page: 1 },
          directory: {
            pages: 1,
            total: 1,
            subjects: [],
            entries: [
              {
                id: "0006043085",
                code: "vzghw",
                name: "MARC RENAULT",
                href: "/instructors/vzghw/marc-renault",
                graded: 6001,
                grades: sampleGrades,
              },
            ],
          },
        },
      }),
    );
    expect(html).toContain("1 instructor starting with M");
  });
});
