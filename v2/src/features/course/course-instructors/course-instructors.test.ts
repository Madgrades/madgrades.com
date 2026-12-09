import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import { withLocale } from "../../../i18n/i18n.ts";
import CourseInstructors from "./course-instructors.astro";

describe("CourseInstructors", () => {
  it("links instructor names to profile pages, offers Filter pills, and never prints GPA numbers", async () => {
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
              gpa: 3.15,
              years: { first: 2018, last: 2026 },
            },
            {
              id: "002",
              name: "Jin-Yi Cai",
              gpa: 3.02,
              years: { first: 2015, last: 2024 },
            },
          ],
        },
      }),
    );
    expect(html).toContain('href="/instructors/001"');
    expect(html).toContain("Marc Renault");
    expect(html).toContain(
      'aria-label="Showing Marc Renault, clear chart filter"',
    );
    expect(html).toContain('href="/courses/gxsj/introduction-to-algorithms"');
    expect(html).toContain("Showing");
    expect(html).toContain('href="/instructors/002"');
    expect(html).toContain("Jin-Yi Cai");
    expect(html).toContain('aria-label="Filter chart by Jin-Yi Cai"');
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=002"',
    );
    expect(html).toContain("Filter");
    expect(html).not.toContain("<svg");
    expect(html).not.toMatch(/\b[0-4]\.\d\d\b/);
  });
});
