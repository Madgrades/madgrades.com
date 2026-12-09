import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { Subject } from "../../../domain/course/course.ts";
import { noGrades } from "../../../domain/grades/grades.ts";
import type { InstructorTimeline as TimelineData } from "../../../domain/instructor/instructor-timeline.ts";
import InstructorTimeline from "./instructor-timeline.astro";

const fall24 = {
  code: 1252,
  season: "fall",
  year: 2024,
  label: "Fall 2024",
} as const;
const spring25 = {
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
      graded: 0,
      averageGraded: 0,
      gpa: undefined,
    },
  ],
]);

const timeline: TimelineData = {
  terms: [spring25, fall24],
  rows: [
    {
      course: {
        course: {
          id: "c1",
          code: "gxsj",
          number: "577",
          subjectCodes: ["266"],
          title: "Introduction to Algorithms",
          graded: 400,
          averageGraded: 200,
          gpa: 3.1,
        },
        grades: noGrades,
        years: { first: 2024, last: 2025 },
      },
      cells: new Map([
        [spring25.code, { term: spring25, sectionCount: 2 }],
        [fall24.code, { term: fall24, sectionCount: 1 }],
      ]),
    },
  ],
};

describe("InstructorTimeline", () => {
  it("renders term columns and links filled cells to the filtered course page", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(InstructorTimeline, {
      props: { timeline, instructorId: "7", subjects },
    });
    expect(html).toContain("Teaching timeline");
    expect(html).toContain("COMP SCI 577");
    expect(html).toContain("Introduction to Algorithms");
    expect(html).toContain("Spring 2025");
    expect(html).toContain("Fall 2024");
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=7&amp;termCode=1254"',
    );
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?instructorId=7&amp;termCode=1252"',
    );
    expect(html).toContain("2 sections");
  });

  it("renders nothing when the timeline is empty", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(InstructorTimeline, {
      props: {
        timeline: { terms: [], rows: [] },
        instructorId: "7",
        subjects,
      },
    });
    expect(html.trim()).toBe("");
  });
});
