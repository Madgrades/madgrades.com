import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import type { Course, Subject } from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import CoursePage from "./course-page.astro";

const fall = {
  code: 1252,
  season: "fall",
  year: 2024,
  label: "Fall 2024",
} as const;
const spring = {
  code: 1254,
  season: "spring",
  year: 2025,
  label: "Spring 2025",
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
  graded: 10,
  averageGraded: 10,
  gpa: 3.5,
};

const counts: GradeCounts = { A: 4, AB: 2, B: 2, BC: 1, C: 1, D: 0, F: 0 };

function makeView(selection: CourseView["selection"]): CourseView {
  return {
    instructorOptions: [
      {
        id: "001",
        name: "Marc Renault",
        gpa: 3.5,
        years: { first: 2020, last: 2025 },
      },
    ],
    termOptions: [
      { ...fall, gpa: 3.5 },
      { ...spring, gpa: 3.4 },
    ],
    selection,
    latestSubjectCodes: ["266"],
    cumulative: { kind: "graded", counts },
    grades: { kind: "graded", counts },
    range: { first: fall, last: spring },
    gpaSeries: [
      { kind: "graded", term: fall, counts },
      { kind: "graded", term: spring, counts },
    ],
    cumulativeGpaSeries: [
      { kind: "graded", term: fall, counts },
      { kind: "graded", term: spring, counts },
    ],
  };
}

async function render(selection: CourseView["selection"]) {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(CoursePage, {
    props: { course, subjects, view: makeView(selection) },
  });
}

describe("CoursePage Reset link", () => {
  it("omits Reset when no filters are active", async () => {
    const html = await render({ instructorId: undefined, termCode: undefined });
    expect(html).not.toContain("reset-pill");
    expect(html).not.toContain("reset-filters");
  });

  it.each([
    ["semester only", { instructorId: undefined, termCode: 1252 }],
    ["instructor only", { instructorId: "001", termCode: undefined }],
    ["semester and instructor", { instructorId: "001", termCode: 1252 }],
  ] as const)(
    "renders Reset links back to the base course URL when %s is active",
    async (_label, selection) => {
      const html = await render(selection);
      expect(html).toMatch(
        /class="quick-pill reset-pill[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms"/,
      );
      expect(html).toMatch(
        /class="reset-filters[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms"/,
      );
      expect(html).toContain(">Reset</a>");
    },
  );

  it("gives the active semester pill its own clear link preserving instructorId", async () => {
    const termOnly = await render({ instructorId: undefined, termCode: 1252 });
    expect(termOnly).toMatch(
      /class="quick-pill-clear[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms" aria-label="Clear Fall 2024"/,
    );

    const both = await render({ instructorId: "001", termCode: 1252 });
    expect(both).toMatch(
      /class="quick-pill-clear[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms\?instructorId=001" aria-label="Clear Fall 2024"/,
    );
  });
});
