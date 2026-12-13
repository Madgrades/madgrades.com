import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import CourseInstructors from "./course-instructors.astro";

describe("CourseInstructors", () => {
  it("renders small-multiple tiles on a shared 0 to 100% scale, links names to profiles, focuses on tap, and never prints GPA numbers", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseInstructors, {
        props: {
          courseUrl: "/courses/gxsj/introduction-to-algorithms",
          selectedId: "001",
          instructors: [
            {
              id: "001",
              name: "Marc Renault",
              years: { first: 2018, last: 2026 },
              termCount: 9,
              grades: gradesFromCounts({
                A: 40,
                AB: 20,
                B: 20,
                BC: 10,
                C: 5,
                D: 3,
                F: 2,
              }),
            },
            {
              id: "002",
              name: "Jin-Yi Cai",
              years: { first: 2015, last: 2024 },
              termCount: 1,
              grades: gradesFromCounts({
                A: 80,
                AB: 10,
                B: 10,
                BC: 0,
                C: 0,
                D: 0,
                F: 0,
              }),
            },
          ],
        },
      }),
    );
    expect(html).toContain('href="/instructors/001"');
    expect(html).toContain("Marc Renault");
    expect(html).toContain("2018 to 2026");
    expect(html).toContain("9 terms");
    expect(html).toContain(
      'aria-label="Showing Marc Renault, clear chart filter"',
    );
    expect(html).toContain('href="/courses/gxsj/introduction-to-algorithms"');
    expect(html).toContain("Showing");
    expect(html).toContain('href="/instructors/002"');
    expect(html).toContain("Jin-Yi Cai");
    expect(html).toContain("1 term");
    expect(html).toContain('aria-label="Filter chart by Jin-Yi Cai"');
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=002"',
    );
    // Shared 0 to 100% scale: 40% A = height 24 (40% of 60), 80% A = height 48 (80% of 60).
    expect(html).toContain('height="24"');
    expect(html).toContain('height="48"');
    // Every bar alike, and the label gives every share, not the mode.
    expect(html).toContain(
      "Marc Renault: A 40%, AB 20%, B 20%, BC 10%, C 5%, D 3%, F 2%",
    );
    expect(html).toContain(
      "Jin-Yi Cai: A 80%, AB 10%, B 10%, BC 0%, C 0%, D 0%, F 0%",
    );
    expect(html).not.toMatch(/class="ci-(bar|grade) top/);
    expect(html).not.toContain("most common");
    // Never prints GPA numbers in instructor tiles.
    expect(html).not.toMatch(/\b[0-4]\.\d\d\b/);
  });

  it("gives each tile its grade count, and fades a tile under 30 grades", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseInstructors, {
        props: {
          courseUrl: "/courses/mgeo/programming-ii",
          instructors: [
            {
              id: "001",
              name: "Gary Dahl",
              years: { first: 2017, last: 2026 },
              termCount: 7,
              grades: gradesFromCounts({
                A: 600,
                AB: 250,
                B: 200,
                BC: 90,
                C: 60,
                D: 25,
                F: 15,
              }),
            },
            {
              id: "002",
              name: "Anthony Sauer",
              years: { first: 2026, last: 2026 },
              termCount: 1,
              grades: gradesFromCounts({
                A: 9,
                AB: 4,
                B: 4,
                BC: 1,
                C: 1,
                D: 0,
                F: 1,
              }),
            },
          ],
        },
      }),
    );
    expect(html).toContain("<span>1,240 grades</span>");
    expect(html).toContain("<span>only 20 grades</span>");
    // One chart faded, with no grade singled out on it.
    expect(html.match(/class="gc ci-chart is-few"/g)).toHaveLength(1);
    const few = html.slice(html.indexOf('class="gc ci-chart is-few"'));
    expect(few.slice(0, few.indexOf("</svg>"))).not.toContain(" top");
  });

  it("preserves termCode in tile focus links", async () => {
    const container = await AstroContainer.create();
    const html = await withLocale("en", () =>
      container.renderToString(CourseInstructors, {
        props: {
          courseUrl: "/courses/gxsj/introduction-to-algorithms",
          selectedId: "001",
          termCode: 1252,
          instructors: [
            {
              id: "001",
              name: "Marc Renault",
              years: { first: 2018, last: 2026 },
              termCount: 9,
              grades: { kind: "none" },
            },
            {
              id: "002",
              name: "Jin-Yi Cai",
              years: { first: 2015, last: 2024 },
              termCount: 4,
              grades: { kind: "none" },
            },
          ],
        },
      }),
    );
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?termCode=1252"',
    );
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=002&amp;termCode=1252"',
    );
    // No grades renders no SVG chart.
    expect(html).not.toContain("<svg");
  });
});
