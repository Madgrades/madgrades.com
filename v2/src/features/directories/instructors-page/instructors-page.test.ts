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
          query: {
            query: "",
            letter: undefined,
            subjects: [],
            instructors: [],
            page: 1,
          },
          directory: {
            pages: 2,
            subjects: [],
            instructors: [],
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
    expect(html).toContain("MARC RENAULT");
    expect(html).toContain("grade-spark");
    expect(html).not.toContain("GPA");
  });

  it("keeps an instructor filter in page links and shows it as a removable chip", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(InstructorsPage, {
        props: {
          query: {
            query: "",
            letter: undefined,
            subjects: ["490"],
            instructors: ["0003024902"],
            page: 1,
          },
          directory: {
            pages: 2,
            subjects: [{ id: "490", label: "Mathematics" }],
            instructors: [{ id: "0003024902", label: "ERIC BACH" }],
            entries: [],
          },
        },
      }),
    );
    expect(html).toContain(
      'href="/instructors?subjects=490&amp;instructors=0003024902&amp;page=2"',
    );
    expect(html).toContain("ERIC BACH");
    expect(html).toContain('href="/instructors?subjects=490"');
  });
});
