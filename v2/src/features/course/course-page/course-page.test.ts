import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import type { Course, Subject } from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import CoursePage from "./course-page.astro";

const fall1996 = {
  code: 1072,
  season: "fall",
  year: 1996,
  label: "Fall 1996",
} as const;
const fall2024 = {
  code: 1252,
  season: "fall",
  year: 2024,
  label: "Fall 2024",
} as const;
const spring2026 = {
  code: 1264,
  season: "spring",
  year: 2026,
  label: "Spring 2026",
} as const;

const subjects = new Map<string, Subject>([
  [
    "266",
    {
      code: "266",
      name: "Computer Sciences",
      abbreviation: "COMP SCI",
      graded: 1000,
      averageGraded: 100,
      gpa: 3.2,
    },
  ],
]);

const course: Course = {
  id: "c1",
  code: "gxsj",
  number: "577",
  subjectCodes: ["266"],
  title: "Introduction to Algorithms",
  graded: 48700,
  averageGraded: 800,
  gpa: 3.2,
};

const cumulativeCounts: GradeCounts = {
  A: 400,
  AB: 200,
  B: 200,
  BC: 100,
  C: 100,
  D: 0,
  F: 0,
};

const filteredCounts: GradeCounts = {
  A: 10,
  AB: 20,
  B: 40,
  BC: 20,
  C: 10,
  D: 0,
  F: 0,
};

async function render(view: CourseView) {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(CoursePage, {
    props: { course, subjects, view },
  });
}

describe("CoursePage", () => {
  it("keeps the all-time span and label in CourseHeading when filtered to ?termCode=1252", async () => {
    const series = [
      { kind: "graded", term: fall1996, counts: cumulativeCounts },
      { kind: "graded", term: fall2024, counts: filteredCounts },
      { kind: "graded", term: spring2026, counts: cumulativeCounts },
    ] as const;
    const view: CourseView = {
      instructorOptions: [
        {
          id: "001",
          name: "Marc Renault",
          gpa: 3.5,
          years: { first: 2020, last: 2025 },
        },
      ],
      termOptions: [
        { ...spring2026, gpa: 3.4 },
        { ...fall2024, gpa: 3.0 },
        { ...fall1996, gpa: 3.4 },
      ],
      selection: { instructorId: undefined, termCode: 1252 },
      latestSubjectCodes: ["266"],
      cumulative: { kind: "graded", counts: cumulativeCounts },
      grades: { kind: "graded", counts: filteredCounts },
      range: { first: fall2024, last: fall2024 },
      gpaSeries: series,
      cumulativeGpaSeries: series,
    };

    const html = await render(view);
    const headingMatch =
      /<header[^>]*class="[^"]*course-heading[^"]*"[\s\S]*?<\/header>/.exec(
        html,
      );
    expect(headingMatch).not.toBeNull();
    const heading = headingMatch?.[0] ?? "";
    expect(heading).toContain("All-time Avg GPA");
    expect(heading).toContain("Fall 1996 to Spring 2026");
    expect(heading).not.toContain(">Fall 2024<");
    expect(html).toContain("Cumulative vs. Fall 2024");
  });
});
