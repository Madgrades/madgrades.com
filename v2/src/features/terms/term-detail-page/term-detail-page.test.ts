import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { termReportSource } from "../../../domain/course/term-source.ts";
import { gradesFromCounts, noGrades } from "../../../domain/grades/grades.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import TermDetailPage from "./term-detail-page.astro";

const sampleGrades = gradesFromCounts({
  A: 45,
  AB: 25,
  B: 15,
  BC: 8,
  C: 5,
  D: 1,
  F: 1,
});

describe("TermDetailPage", () => {
  it("renders a graded semester with campus-wide grade chart, GPA lockup, source links, and course sparklines without row GPAs", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(TermDetailPage, {
        props: {
          view: {
            term: {
              code: 1264,
              season: "spring",
              year: 2026,
              label: "Spring 2026",
            },
            slug: "spring-2026",
            status: "graded",
            grades: sampleGrades,
            termSource: termReportSource(1264),
            totalCourses: 120,
            courses: [
              {
                code: "gxsj",
                title: "Introduction to Algorithms",
                codes: ["COMP SCI 577"],
                href: "/courses/gxsj?termCode=1264",
                cues: {
                  grades: sampleGrades,
                  lastTerm: {
                    code: 1264,
                    season: "spring",
                    year: 2026,
                    label: "Spring 2026",
                  },
                  recentTerms: [],
                  gradedPerYear: 900,
                },
                termGraded: 1412,
              },
            ],
            popularSubjects: [
              {
                code: "266",
                abbreviation: "COMP SCI",
                name: "Computer Sciences",
                href: "/search?subjects=266&term=1264",
                courseCount: 5,
              },
            ],
            searchAllHref: "/search?term=1264",
            previous: {
              term: {
                code: 1262,
                season: "fall",
                year: 2025,
                label: "Fall 2025",
              },
              href: "/terms/fall-2025",
            },
            next: {
              term: {
                code: 1272,
                season: "fall",
                year: 2026,
                label: "Fall 2026",
              },
              href: "/terms/fall-2026",
            },
          },
        },
      }),
    );

    expect(html).toContain("Spring 2026");
    expect(html).toContain("Graded");
    expect(html).toContain("3.44");
    expect(html).toContain("Grade distribution");
    expect(html).toContain('href="/sources/pdf/1264.pdf"');
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv",
    );
    expect(html).toContain("120 courses offered");
    expect(html).toContain('href="/courses/gxsj?termCode=1264"');
    expect(html).toContain('href="/search?subjects=266&amp;term=1264"');
    expect(html).toContain('href="/terms/fall-2025"');
    expect(html).toContain('href="/terms/fall-2026"');
    expect(html).toContain("grade-spark");
    // This term's count, not the yearly average (#728).
    expect(html).toContain("1,412 grades in Spring 2026");
    expect(html).not.toContain("graded/yr");
    expect(html).toContain('href="#sources"');
    expect(html).toContain('id="sources"');
    expect(html).toContain("<math");
    const listStart = html.indexOf('<ol class="course-list"');
    const courseListSection = html.slice(
      listStart,
      html.indexOf("</ol>", listStart),
    );
    expect(courseListSection).not.toMatch(/\b[0-4]\.\d\d\b/);
  });

  it("renders an upcoming ungraded semester cleanly without a chart", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(TermDetailPage, {
        props: {
          view: {
            term: {
              code: 1272,
              season: "fall",
              year: 2026,
              label: "Fall 2026",
            },
            slug: "fall-2026",
            status: "upcoming",
            grades: noGrades,
            termSource: undefined,
            totalCourses: 0,
            courses: [],
            popularSubjects: [],
            searchAllHref: "/search?term=1272",
            previous: undefined,
            next: undefined,
          },
        },
      }),
    );

    expect(html).toContain("Fall 2026");
    expect(html).toContain("Grades not released yet");
    expect(html).toContain("No courses listed for this semester.");
    expect(html).not.toContain("chart-card");
  });

  it("renders a summer semester as directory-only without Grades not released yet or an empty chart", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(TermDetailPage, {
        props: {
          view: {
            term: {
              code: 1206,
              season: "summer",
              year: 2020,
              label: "Summer 2020",
            },
            slug: "summer-2020",
            status: "directory-only",
            grades: noGrades,
            termSource: undefined,
            totalCourses: 18,
            courses: [],
            popularSubjects: [],
            searchAllHref: "/search?term=1206",
            previous: undefined,
            next: undefined,
          },
        },
      }),
    );

    expect(html).toContain("Summer 2020");
    expect(html).toContain("No grades available");
    expect(html).toContain("UW-Madison does not publish summer grade reports.");
    expect(html).not.toContain("Grades not released yet");
    expect(html).not.toContain("chart-card");
  });
});
