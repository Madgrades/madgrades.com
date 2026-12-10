import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import type { Course, Subject } from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import type { Timeframe, TimeframeSource } from "../../../domain/terms/timeframe.ts";
import CoursePage from "./course-page.astro";

const fall1996 = {
  code: 1072,
  season: "fall",
  year: 1996,
  label: "Fall 1996",
} as const;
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
  graded: 10,
  averageGraded: 10,
  gpa: 3.5,
};

const counts: GradeCounts = { A: 4, AB: 2, B: 2, BC: 1, C: 1, D: 0, F: 0 };

function makeView(
  selection: CourseView["selection"],
  overrides: Partial<CourseView> = {},
): CourseView {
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
    ...overrides,
  };
}

async function render(
  selection: CourseView["selection"],
  overrides: Partial<CourseView> = {},
  extraProps: {
    latestTermCode?: number;
    timeframe?: Timeframe;
    timeframeSource?: TimeframeSource;
  } = {},
) {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(CoursePage, {
    props: {
      course,
      subjects,
      view: makeView(selection, overrides),
      ...extraProps,
    },
  });
}

describe("CoursePage heading", () => {
  it("keeps the all-time span and label in CourseHeading when filtered to ?termCode=1252", async () => {
    const filteredCounts: GradeCounts = {
      A: 10,
      AB: 20,
      B: 40,
      BC: 20,
      C: 10,
      D: 0,
      F: 0,
    };
    const series = [
      { kind: "graded", term: fall1996, counts },
      { kind: "graded", term: fall, counts: filteredCounts },
      { kind: "graded", term: spring2026, counts },
    ] as const;

    const html = await render(
      { instructorId: undefined, termCode: 1252 },
      {
        grades: { kind: "graded", counts: filteredCounts },
        range: { first: fall, last: fall },
        gpaSeries: series,
        cumulativeGpaSeries: series,
      },
    );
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

describe("CoursePage timeframe scoping", () => {
  it("labels Last 5 yrs in CourseHeading, dims out-of-window bars, and stamps span in downloads", async () => {
    const lowCounts: GradeCounts = {
      A: 10,
      AB: 10,
      B: 40,
      BC: 20,
      C: 20,
      D: 0,
      F: 0,
    };
    const highCounts: GradeCounts = {
      A: 70,
      AB: 20,
      B: 10,
      BC: 0,
      C: 0,
      D: 0,
      F: 0,
    };
    const series = [
      { kind: "graded", term: fall1996, counts: lowCounts },
      { kind: "graded", term: fall, counts: highCounts },
      { kind: "graded", term: spring2026, counts: highCounts },
    ] as const;

    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {
        cumulative: { kind: "graded", counts: lowCounts },
        grades: { kind: "graded", counts: lowCounts },
        range: { first: fall1996, last: spring2026 },
        gpaSeries: series,
        cumulativeGpaSeries: series,
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "url",
      },
    );

    expect(html).toContain("Last 5 yrs Avg GPA");
    expect(html).toContain("Fall 2024 to Spring 2026");
    expect(html).toContain("window-band");
    expect(html).toContain("out-of-window");
    expect(html).toContain("comp-sci-577-last-5-yrs-2024-2026");
  });

  it("shows a quiet drift hint on All time when 5-year GPA differs by >= 0.15", async () => {
    const lowCounts: GradeCounts = {
      A: 10,
      AB: 10,
      B: 40,
      BC: 20,
      C: 20,
      D: 0,
      F: 0,
    };
    const highCounts: GradeCounts = {
      A: 70,
      AB: 20,
      B: 10,
      BC: 0,
      C: 0,
      D: 0,
      F: 0,
    };
    const series = [
      { kind: "graded", term: fall1996, counts: lowCounts },
      { kind: "graded", term: spring2026, counts: highCounts },
    ] as const;

    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {
        cumulative: { kind: "graded", counts: lowCounts },
        grades: { kind: "graded", counts: lowCounts },
        range: { first: fall1996, last: spring2026 },
        gpaSeries: series,
        cumulativeGpaSeries: series,
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "all" },
      },
    );

    expect(html).toContain("3.80 last 5 yrs");
    expect(html).toContain("range=5y");
  });

  it("falls back to All time with a notice when a retired course has 0 grades in last 5 yrs", async () => {
    const series = [{ kind: "graded", term: fall1996, counts }] as const;
    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {
        cumulative: { kind: "graded", counts },
        grades: { kind: "graded", counts },
        range: { first: fall1996, last: fall1996 },
        gpaSeries: series,
        cumulativeGpaSeries: series,
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "cookie",
      },
    );

    expect(html).toContain("All-time Avg GPA");
    expect(html).toContain("Last taught Fall 1996 · showing all time");
  });
});
