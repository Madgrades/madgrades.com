import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { FeaturedCourse as FeaturedCourseModel } from "../load-home.ts";
import FeaturedCourse from "./featured-course.astro";

const grades = {
  kind: "graded",
  counts: {
    A: 44,
    AB: 15,
    B: 17,
    BC: 7,
    C: 8,
    D: 4,
    F: 5,
  },
} as const;

const courses: FeaturedCourseModel[] = [
  {
    id: "1",
    href: "/courses/csa/programming-ii",
    primaryCode: "COMP SCI 300",
    codes: ["COMP SCI 300"],
    title: "Programming II",
    grades,
    cues: {
      grades,
      lastTerm: { code: 1262, season: "fall", year: 2025, label: "Fall 2025" },
      recentTerms: [
        { code: 1262, season: "fall", year: 2025, label: "Fall 2025" },
        { code: 1252, season: "fall", year: 2024, label: "Fall 2024" },
      ],
      gradedPerYear: 950,
    },
    graded: 12450,
  },
  {
    id: "2",
    href: "/courses/psya/intro-to-psychology",
    primaryCode: "PSYCH 202",
    codes: ["PSYCH 202"],
    title: "Introduction to Psychology",
    grades,
    cues: {
      grades,
      lastTerm: { code: 1262, season: "fall", year: 2025, label: "Fall 2025" },
      recentTerms: [
        { code: 1262, season: "fall", year: 2025, label: "Fall 2025" },
      ],
      gradedPerYear: 2400,
    },
    graded: 45200,
  },
];

describe("FeaturedCourse", () => {
  it("renders radio tabs, 7 grade bars, cues, and no GPA", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FeaturedCourse, {
      props: { courses },
    });
    expect(html).toContain("COMP SCI 300");
    expect(html).toContain("PSYCH 202");
    expect(html).toContain("Programming II");
    expect(html).toContain('href="/courses/csa/programming-ii"');
    expect(html).toContain("12,450 grades");
    expect(html.match(/class="fc-col\b/g)).toHaveLength(14);
    expect(html.toLowerCase()).not.toContain("specimen");
    expect(html).not.toMatch(/\b[0-4]\.\d\d\b/);
  });

  it("renders nothing when there are no courses", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FeaturedCourse, {
      props: { courses: [] },
    });
    expect(html.trim()).toBe("");
  });
});
