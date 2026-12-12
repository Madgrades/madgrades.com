import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { termFromCode } from "../../../domain/terms/term.ts";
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
            sort: "students",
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
                activity: undefined,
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

  it("marks what each name matched in a search, typos included", async () => {
    const container = await AstroContainer.create();
    const render = (query: string) =>
      withLocale("en", () =>
        container.renderToString(InstructorsPage, {
          props: {
            query: {
              query,
              letter: undefined,
              subjects: [],
              instructors: [],
              sort: "students",
              page: 1,
            },
            directory: {
              pages: 1,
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
                  activity: undefined,
                },
              ],
            },
          },
        }),
      );
    expect(await render("marc ren")).toMatch(
      /<mark[^>]*>MARC<\/mark> <mark[^>]*>REN<\/mark>AULT/,
    );
    expect(await render("renualt")).toMatch(/MARC <mark[^>]*>RENAULT<\/mark>/);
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
            sort: "students",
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

  it("keeps the sort in page links and shows each row's courses and last term", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(InstructorsPage, {
        props: {
          query: {
            query: "",
            letter: undefined,
            subjects: ["266"],
            instructors: [],
            sort: "recent",
            page: 1,
          },
          directory: {
            pages: 3,
            subjects: [{ id: "266", label: "Computer Sciences" }],
            instructors: [],
            entries: [
              {
                id: "0006043085",
                code: "vzghw",
                name: "MARC RENAULT",
                href: "/instructors/vzghw/marc-renault",
                graded: 6001,
                grades: sampleGrades,
                activity: { courseCount: 1, lastTerm: termFromCode(1262) },
              },
            ],
          },
        },
      }),
    );
    expect(html).toContain(
      'href="/instructors?subjects=266&amp;sort=recent&amp;page=2"',
    );
    expect(html).toMatch(/<option value="recent" selected/);
    expect(html).toMatch(/<input type="hidden" name="subjects" value="266"/);
    expect(html).toContain("1 course · last taught Fall 2025");
    // A letter's list is A to Z, so its link drops the sort.
    expect(html).toContain('href="/instructors?letter=M"');
  });

  it("has no sort control for a letter or a search, which have their own order", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(InstructorsPage, {
        props: {
          query: {
            query: "",
            letter: "M",
            subjects: [],
            instructors: [],
            sort: "courses",
            page: 1,
          },
          directory: { pages: 1, subjects: [], instructors: [], entries: [] },
        },
      }),
    );
    expect(html).not.toContain("data-directory-sort");
  });
});
