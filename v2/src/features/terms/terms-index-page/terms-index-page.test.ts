import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
import TermsIndexPage from "./terms-index-page.astro";

describe("TermsIndexPage", () => {
  it("renders upcoming and graded academic year groups without GPA numbers", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(TermsIndexPage, {
        props: {
          index: {
            upcoming: [
              {
                term: {
                  code: 1272,
                  season: "fall",
                  year: 2026,
                  label: "Fall 2026",
                },
                slug: "fall-2026",
                href: "/terms/fall-2026",
                status: "upcoming",
              },
              {
                term: {
                  code: 1266,
                  season: "summer",
                  year: 2026,
                  label: "Summer 2026",
                },
                slug: "summer-2026",
                href: "/terms/summer-2026",
                status: "directory-only",
              },
            ],
            years: [
              {
                startYear: 2025,
                label: "2025-2026",
                decade: 2020,
                terms: [
                  {
                    term: {
                      code: 1264,
                      season: "spring",
                      year: 2026,
                      label: "Spring 2026",
                    },
                    slug: "spring-2026",
                    href: "/terms/spring-2026",
                    status: "graded",
                  },
                  {
                    term: {
                      code: 1262,
                      season: "fall",
                      year: 2025,
                      label: "Fall 2025",
                    },
                    slug: "fall-2025",
                    href: "/terms/fall-2025",
                    status: "graded",
                  },
                ],
              },
              {
                startYear: 1996,
                label: "1996-1997",
                decade: 1990,
                terms: [
                  {
                    term: {
                      code: 972,
                      season: "fall",
                      year: 1996,
                      label: "Fall 1996",
                    },
                    slug: "fall-1996",
                    href: "/terms/fall-1996",
                    status: "graded",
                  },
                ],
              },
            ],
            decades: [2020, 1990],
            total: 4,
            gradedCount: 3,
            firstTerm: {
              code: 972,
              season: "fall",
              year: 1996,
              label: "Fall 1996",
            },
            newestGraded: {
              code: 1264,
              season: "spring",
              year: 2026,
              label: "Spring 2026",
            },
          },
        },
      }),
    );

    expect(html).toContain("Semesters");
    expect(html).toContain('href="#decade-2020"');
    expect(html).toContain('href="#decade-1990"');
    expect(html).toContain('href="/terms/fall-2026"');
    expect(html).toContain("Grades not released yet");
    expect(html).toContain('href="/terms/summer-2026"');
    expect(html).toContain("No grades available");
    expect(html).toContain("2025-2026");
    expect(html).toContain('href="/terms/spring-2026"');
    expect(html).not.toContain("GPA");
  });

  it("renders an empty message when no semesters exist", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(TermsIndexPage, {
        props: {
          index: {
            upcoming: [],
            years: [],
            decades: [],
            total: 0,
            gradedCount: 0,
            firstTerm: undefined,
            newestGraded: undefined,
          },
        },
      }),
    );
    expect(html).toContain("No semesters found.");
  });
});
