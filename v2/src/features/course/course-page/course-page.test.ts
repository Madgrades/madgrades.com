import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import type {
  CatalogDesignations,
  EnrollmentRank,
} from "../../../domain/course/course-tags.ts";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import type {
  Course,
  CourseGrades,
  Subject,
} from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import {
  noNonLetterGrades,
  nonLetterFromCounts,
} from "../../../domain/grades/non-letter-grades.ts";
import type { SubjectView } from "../../../domain/subject/subject-view.ts";
import type {
  Timeframe,
  TimeframeSource,
} from "../../../domain/terms/timeframe.ts";
import type { EnrollmentPoint } from "../../../domain/course/enrollment-history.ts";
import type { GuideRequisites } from "../../../domain/prerequisites/guide-requisites.ts";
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
    hasPrerequisitesPage: false,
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
    hasNonDefaultCookie?: boolean;
    baseline?: "subject" | "5y";
    subjectBaseline?: SubjectView;
    courseGrades?: CourseGrades;
    enrollment?: readonly EnrollmentPoint[];
    requisites?: GuideRequisites;
    enrollmentRank?: EnrollmentRank;
    designations?: CatalogDesignations;
  } = {},
  requestUrl?: string,
) {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(CoursePage, {
    ...(requestUrl === undefined ? {} : { request: new Request(requestUrl) }),
    props: {
      course,
      subjects,
      view: makeView(selection, overrides),
      ...extraProps,
    },
  });
}

function headingOf(html: string): string {
  return (
    /<header[^>]*class="[^"]*course-heading[^"]*"[\s\S]*?<\/header>/.exec(
      html,
    )?.[0] ?? ""
  );
}

describe("CoursePage heading", () => {
  it("shows the selected term's GPA, grade count and span in CourseHeading, named for the term, when filtered to ?termCode=1252", async () => {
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
    const heading = headingOf(html);
    expect(heading).toMatch(
      /<span class="numeral big[^"]*"[^>]*>3\.00<\/span>/,
    );
    expect(heading).toContain(">Avg GPA<");
    expect(heading).not.toContain("All-time Avg GPA");
    expect(heading).toContain("100 grades");
    expect(heading).not.toContain("Fall 1996 to Spring 2026");
    expect(heading).toContain('href="#sources-selection"');
    // Rendered through ui/gpa-value, which marks the number for the canaries.
    expect(heading).toMatch(
      /<span class="numeral big[^"]*" data-sources="#sources-selection">3\.00<\/span>/,
    );
    expect(heading).toMatch(/<span class="gpa-scope[^"]*">Fall 2024<\/span>/);
    expect(html).toContain("Fall 2024, all instructors");
  });

  it("shows the instructor's GPA in CourseHeading, matching the instructor's chart series and the first Sources calculation, with all instructors explained second", async () => {
    const instructorCounts: GradeCounts = {
      A: 10,
      AB: 0,
      B: 0,
      BC: 0,
      C: 0,
      D: 0,
      F: 0,
    };
    const html = await render(
      { instructorId: "001", termCode: undefined },
      {
        grades: { kind: "graded", counts: instructorCounts },
        range: { first: spring, last: spring },
        gpaSeries: [
          { kind: "no-grades", term: fall },
          { kind: "graded", term: spring, counts: instructorCounts },
        ],
      },
    );
    const heading = headingOf(html);
    expect(heading).toMatch(
      /<span class="numeral big[^"]*"[^>]*>4\.00<\/span>/,
    );
    expect(heading).toMatch(
      /<span class="gpa-scope[^"]*">Marc Renault<\/span>/,
    );
    expect(heading).toContain("All-time Avg GPA");
    expect(heading).toContain("10 grades");
    expect(heading).toContain("Spring 2025");
    expect(heading).toContain('href="#sources-selection"');
    expect(html).toMatch(
      /Marc Renault · 4\.00 GPA<\/span><sup[^>]*><a class="gpa-footnote[^"]*" href="#sources-selection"/,
    );
    expect(html).toMatch(
      /All instructors · 3\.\d\d GPA<\/span><sup[^>]*><a class="gpa-footnote[^"]*" href="#sources-cumulative"/,
    );
    const sources =
      /<details id="sources"[\s\S]*?<\/details>/.exec(html)?.[0] ?? "";
    const selectionBlock =
      /id="sources-selection"[\s\S]*?(?=id="sources-cumulative")/.exec(
        sources,
      )?.[0] ?? "";
    const cumulativeBlock =
      /id="sources-cumulative"[\s\S]*$/.exec(sources)?.[0] ?? "";
    expect(selectionBlock).toContain(
      "GPA calculation (Marc Renault, Spring 2025)",
    );
    expect(selectionBlock).toContain('<mn class="math-result">4.00</mn>');
    expect(cumulativeBlock).toContain(
      "GPA calculation (All instructors, Fall 2024 to Spring 2025)",
    );
    expect(cumulativeBlock).toMatch(/<mn class="math-result">3\.\d\d<\/mn>/);
  });

  it("keeps the all-time course GPA, its † to #sources and one calculation when nothing is filtered", async () => {
    const html = await render({ instructorId: undefined, termCode: undefined });
    const heading = headingOf(html);
    expect(heading).toContain("All-time Avg GPA");
    expect(heading).not.toMatch(/<span class="gpa-scope/);
    expect(heading).toContain('href="#sources"');
    expect(html).not.toContain("sources-selection");
    expect(html).not.toContain("sources-cumulative");
  });
});

describe("CoursePage Clear and Reset links", () => {
  it("omits them when no filters are active", async () => {
    const html = await render({ instructorId: undefined, termCode: undefined });
    expect(html).not.toContain("reset-pill");
    expect(html).not.toContain("clear-link");
  });

  // With the timeframe at its default, going back only empties the term
  // and instructor, so it says Clear with how many (docs/DESIGN.md).
  it.each([
    ["semester only", { instructorId: undefined, termCode: 1252 }, 1],
    ["instructor only", { instructorId: "001", termCode: undefined }, 1],
    ["semester and instructor", { instructorId: "001", termCode: 1252 }, 2],
  ] as const)(
    "renders Clear links back to the base course URL when %s is active",
    async (_label, selection, count) => {
      const html = await render(selection);
      expect(html).toMatch(
        /class="quick-pill reset-pill[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms"/,
      );
      expect(html).toMatch(
        /class="clear-link[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms"/,
      );
      expect(html).toContain(`>Clear (${String(count)})</span>`);
      expect(html).not.toContain(">Reset</span>");
    },
  );

  it("gives the active semester pill its own clear link preserving instructorId", async () => {
    const termOnly = await render({ instructorId: undefined, termCode: 1252 });
    expect(termOnly).toMatch(
      /class="[^"]*quick-pill-clear[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms" aria-label="Remove Fall 2024"/,
    );

    const both = await render({ instructorId: "001", termCode: 1252 });
    expect(both).toMatch(
      /class="[^"]*quick-pill-clear[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms\?instructorId=001" aria-label="Remove Fall 2024"/,
    );
  });

  it("renders the mobile Instructor quick-pill and an instructor picker for every width inside Filters", async () => {
    const unfiltered = await render({
      instructorId: undefined,
      termCode: undefined,
    });
    expect(unfiltered).toMatch(
      /data-opens-sheet="course-filters"[^>]*data-focus-picker="instructor"/,
    );
    expect(unfiltered).toContain('data-picker-field="instructor"');
    expect(unfiltered).not.toContain("instructor-field-phone");

    const filtered = await render({ instructorId: "001", termCode: 1252 });
    expect(filtered).toMatch(
      /class="[^"]*quick-pill-clear[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms\?termCode=1252" aria-label="Remove Marc Renault"/,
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

  it("notes each picker option with the GPA its pick shows under the timeframe and instructor (#590)", async () => {
    const low: GradeCounts = {
      A: 10,
      AB: 10,
      B: 40,
      BC: 20,
      C: 20,
      D: 0,
      F: 0,
    };
    const high: GradeCounts = { A: 70, AB: 20, B: 10, BC: 0, C: 0, D: 0, F: 0 };
    const both: GradeCounts = {
      A: 80,
      AB: 30,
      B: 50,
      BC: 20,
      C: 20,
      D: 0,
      F: 0,
    };
    // Marc Renault taught Fall 1996 (low) and Fall 2024 (high); Fall 2024
    // also had a low section by someone else.
    const courseGrades: CourseGrades = {
      total: { kind: "graded", counts: both },
      offerings: [
        {
          termCode: fall1996.code,
          grades: { kind: "graded", counts: low },
          sections: [
            {
              section: "001",
              instructorIds: ["001"],
              grades: { kind: "graded", counts: low },
            },
          ],
        },
        {
          termCode: fall.code,
          grades: { kind: "graded", counts: both },
          sections: [
            {
              section: "001",
              instructorIds: ["001"],
              grades: { kind: "graded", counts: high },
            },
            {
              section: "002",
              instructorIds: ["002"],
              grades: { kind: "graded", counts: low },
            },
          ],
        },
      ],
      instructors: new Map([
        ["001", { kind: "graded", counts: both }],
        ["002", { kind: "graded", counts: low }],
      ]),
    };
    const html = await render(
      { instructorId: "001", termCode: undefined },
      {
        // As the API sends them: all-time and course-wide.
        instructorOptions: [
          {
            id: "001",
            name: "Marc Renault",
            gpa: 3.33,
            years: { first: 1996, last: 2024 },
          },
          {
            id: "002",
            name: "Second Prof",
            gpa: 2.85,
            years: { first: 2024, last: 2024 },
          },
        ],
        termOptions: [
          { ...fall, gpa: 3.33 },
          { ...fall1996, gpa: 2.85 },
        ],
        cumulative: { kind: "graded", counts: both },
        grades: { kind: "graded", counts: both },
        range: { first: fall1996, last: fall },
        gpaSeries: [
          { kind: "graded", term: fall1996, counts: low },
          { kind: "graded", term: fall, counts: high },
        ],
        cumulativeGpaSeries: [
          { kind: "graded", term: fall1996, counts: low },
          { kind: "graded", term: fall, counts: both },
        ],
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "url",
        courseGrades,
      },
    );
    const note = (value: string) =>
      new RegExp(`<option value="${value}"[^>]*data-note="([^"]*)"`).exec(
        html,
      )?.[1];
    expect(headingOf(html)).toMatch(
      /<span class="numeral big[^"]*"[^>]*>3\.80<\/span>/,
    );
    expect(note("001")).toBe("3.80");
    expect(note("002")).toBe("2.85");
    expect(note(String(fall.code))).toBe("3.80");
    expect(note(String(fall1996.code))).toBe("2.85");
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
    expect(html).toContain("Last taught Fall 1996, so this shows all years.");
  });

  it("elevates instructor timeframe fallback into a prominent callout with a Clear instructor link preserving the requested range", async () => {
    const courseSeries = [
      { kind: "graded", term: fall1996, counts },
      { kind: "graded", term: spring2026, counts },
    ] as const;
    const instructorSeries = [
      { kind: "graded", term: fall1996, counts },
    ] as const;

    const html = await render(
      { instructorId: "001", termCode: undefined },
      {
        cumulative: { kind: "graded", counts },
        grades: { kind: "graded", counts },
        range: { first: fall1996, last: fall1996 },
        gpaSeries: instructorSeries,
        cumulativeGpaSeries: courseSeries,
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "url",
      },
    );

    expect(html).not.toContain('class="timeframe-notice"');
    expect(html).toContain("fallback-callout");
    expect(html).toContain(
      "Marc Renault has no grades in the last 5 years. Showing all-time grades instead.",
    );
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?range=5y"',
    );
    expect(html).toContain(">Clear instructor</a>");
  });

  it("uses entity-vs-entity legend labels and a clear timeframe subtitle when comparing an instructor within a scoped timeframe", async () => {
    const series = [
      { kind: "graded", term: fall1996, counts },
      { kind: "graded", term: fall, counts },
      { kind: "graded", term: spring2026, counts },
    ] as const;

    const html = await render(
      { instructorId: "001", termCode: undefined },
      {
        cumulative: { kind: "graded", counts },
        grades: { kind: "graded", counts },
        range: { first: fall1996, last: spring2026 },
        gpaSeries: series,
        cumulativeGpaSeries: series,
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "10y" },
        timeframeSource: "url",
      },
    );

    expect(html).toContain("Last 10 yrs, Marc Renault");
    expect(html).toContain(
      "Filtered to Last 10 yrs (Fall 2024 to Spring 2026)",
    );
    expect(html).toContain("All instructors · ");
    expect(html).not.toContain("Last 10 yrs vs. Marc Renault");
    expect(html).not.toContain("Last 10 yrs · ");
  });

  it("keeps course structure and filters visible when a filtered instructor and semester has zero A-F letter grades", async () => {
    const html = await render(
      { instructorId: "001", termCode: 1244 },
      {
        cumulative: { kind: "graded", counts },
        grades: { kind: "none" },
        range: undefined,
      },
    );

    expect(html).not.toContain("No grades have been reported for this course.");
    expect(html).toContain("filtered-empty");
    expect(html).toContain(
      "Marc Renault taught this course in Spring 2024, but no A to F grades were reported.",
    );
    expect(html).toContain(">Clear filters</span>");
    expect(html).toContain(">View all terms</a>");
    expect(html).toContain('id="course-filters"');
    expect(html).toContain('id="gpa-by-term"');
    expect(html).toContain("course-instructors");
    expect(html).toContain("offering-pattern");
  });

  it("hides redundant quick Reset pill when only Last 5 yrs is active and routes clear/reset through /timeframe", async () => {
    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {},
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "url",
        hasNonDefaultCookie: true,
      },
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=5y",
    );
    expect(html).not.toContain("reset-pill");
    expect(html).toMatch(
      /class="[^"]*quick-pill-clear[^"]*" href="\/timeframe\?to=all&amp;back=%2Fcourses%2Fgxsj%2Fintroduction-to-algorithms"/,
    );
    expect(html).toMatch(
      /class="clear-link[^"]*" href="\/timeframe\?to=all&amp;back=%2Fcourses%2Fgxsj%2Fintroduction-to-algorithms"/,
    );
    // Going back puts the timeframe back to all time, so it says Reset.
    expect(html).toContain(">Reset</span>");
    expect(html).not.toContain(">Clear (");
  });

  it("says Clear and keeps a saved timeframe when only the term or instructor is set", async () => {
    const fromCookie = await render(
      { instructorId: undefined, termCode: 1252 },
      {},
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "cookie",
        hasNonDefaultCookie: true,
      },
    );
    expect(fromCookie).toMatch(
      /class="clear-link[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms"/,
    );
    expect(fromCookie).toContain(">Clear (1)</span>");
    expect(fromCookie).not.toContain(">Reset</span>");

    const explicitAll = await render(
      { instructorId: undefined, termCode: 1252 },
      {},
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "all" },
        timeframeSource: "url",
        hasNonDefaultCookie: true,
      },
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=all&termCode=1252",
    );
    expect(explicitAll).toMatch(
      /class="clear-link[^"]*" href="\/courses\/gxsj\/introduction-to-algorithms\?range=all"/,
    );
  });

  it("preserves explicit ?range=all across BaselineToggle and in-page links when mg_range=5y cookie is active", async () => {
    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {},
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "all" },
        timeframeSource: "url",
        hasNonDefaultCookie: true,
      },
      "https://madgrades.com/courses/gxsj/introduction-to-algorithms?range=all",
    );
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?range=all&amp;baseline=subject"',
    );
    expect(html).toMatch(/<input type="hidden" name="range" value="all"[^>]*>/);
  });

  it("disables unavailable 5y and 10y rows inside TimeframePopover for retired courses", async () => {
    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {
        range: { first: fall1996, last: fall1996 },
        gpaSeries: [{ kind: "graded", term: fall1996, counts }],
        cumulativeGpaSeries: [{ kind: "graded", term: fall1996, counts }],
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "all" },
      },
    );
    expect(html).toContain('data-timeframe-disabled="5y"');
    expect(html).toContain('data-timeframe-disabled="10y"');
    expect(html).toContain("No grades");
  });
});

describe("CoursePage source citations", () => {
  const sampleSources = [
    {
      termCode: 1072,
      pdfPageStart: 42,
      pdfPageEnd: 42,
      cleanCsvLineStart: 15,
      cleanCsvLineEnd: 16,
      rawCsvLineStart: 30,
      rawCsvLineEnd: 31,
      pdfUrl:
        "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1072-grades.pdf#page=42",
      cleanCsvUrl:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1072.csv#L15-L16",
      rawCsvUrl:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1072-PDGR.csv#L30-L31",
    },
    {
      termCode: 1252,
      pdfPageStart: 290,
      pdfPageEnd: 290,
      cleanCsvLineStart: 120,
      cleanCsvLineEnd: 125,
      rawCsvLineStart: 400,
      rawCsvLineEnd: 405,
      pdfUrl:
        "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1252-grades.pdf#page=290",
      cleanCsvUrl:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1252.csv#L120-L125",
      rawCsvUrl:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1252-PDGR.csv#L400-L405",
    },
    {
      termCode: 1264,
      pdfPageStart: 110,
      pdfPageEnd: 111,
      cleanCsvLineStart: 421,
      cleanCsvLineEnd: 424,
      rawCsvLineStart: 812,
      rawCsvLineEnd: 815,
      pdfUrl:
        "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=110",
      cleanCsvUrl:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L421-L424",
      rawCsvUrl:
        "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv#L812-L815",
    },
  ] as const;

  const threeTermSeries = [
    { kind: "graded", term: fall1996, counts },
    { kind: "graded", term: fall, counts },
    { kind: "graded", term: spring2026, counts },
  ] as const;

  it("keeps single-term attribution on Grade distribution while GPA by term always shows all-term citations and table Report links", async () => {
    const html = await render(
      { instructorId: undefined, termCode: 1252 },
      {
        gpaSeries: threeTermSeries,
        cumulativeGpaSeries: threeTermSeries,
        termSources: sampleSources,
      },
    );

    const gpaIdx = html.indexOf('id="gpa-by-term"');
    expect(gpaIdx).toBeGreaterThan(0);
    const gradeSection = html.slice(0, gpaIdx);
    const gpaSection = html.slice(gpaIdx);

    // Grade distribution: single-term attribution.
    expect(gradeSection).toContain("Fall 2024 Grade Report (p. 290)");
    expect(gradeSection).toContain('href="/sources/pdf/1252.pdf#page=290"');
    expect(gradeSection).toContain("1252.csv?plain=1#L120-L125");
    expect(gradeSection).toContain("Raw CSV");

    // GPA by term: multi-term attribution covering all 3 terms, never single-term Grade Report.
    expect(gpaSection).not.toContain("Fall 2024 Grade Report (p. 290)");
    expect(gpaSection).toContain("UW-Madison Registrar");
    expect(gpaSection).toContain("3 semester reports");
    expect(gpaSection).toContain('aria-current="true"');
    expect(gpaSection).toContain("Selected");
    expect(gpaSection).toContain('href="/sources/pdf/1072.pdf#page=42"');
    expect(gpaSection).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(gpaSection).toContain("1264.csv?plain=1#L421-L424");
    expect(gpaSection).toContain(
      'aria-label="Report a data issue for Fall 2024"',
    );
    expect(gpaSection).toContain('title="Report a data issue"');
    expect(gpaSection).not.toContain(">Report</a>");
  });

  it("links each term's GPA in the GPA by term table to its citation row with that GPA's counts (#592)", async () => {
    const instructorCounts: GradeCounts = {
      A: 10,
      AB: 0,
      B: 0,
      BC: 0,
      C: 0,
      D: 0,
      F: 0,
    };
    const html = await render(
      { instructorId: "001", termCode: undefined },
      {
        grades: { kind: "graded", counts: instructorCounts },
        range: { first: fall, last: fall },
        gpaSeries: [{ kind: "graded", term: fall, counts: instructorCounts }],
        cumulativeGpaSeries: threeTermSeries,
        termSources: sampleSources,
      },
    );
    const gpaSection = html.slice(html.indexOf('id="gpa-by-term"'));
    // Fall 2024 is the instructor's term: their GPA is cited, with their counts.
    expect(gpaSection).toMatch(
      /<th scope="row"[^>]*>Fall 2024<\/th><td[^>]*>3\.35(?:<span class="graded-inline"[^>]*>[^<]*<\/span>)?<\/td><td class="graded-cell"[^>]*>[^<]*<\/td><td[^>]*>4\.00<a class="term-cite" href="#gpa-term-1252"/,
    );
    expect(gpaSection).toMatch(
      /<li id="gpa-term-1252"[^>]*>[\s\S]*?<math class="math math-inline" aria-label="GPA: \(10 × 4\.0 \+ 0 × 3\.5 \+ 0 × 3\.0 \+ 0 × 2\.5 \+ 0 × 2\.0 \+ 0 × 1\.0 \+ 0 × 0\) divided by 10 equals 4\.00">[\s\S]*?<mn class="math-result">4\.00<\/mn>/,
    );
    // Fall 1996 has only the course's grades, so the course's are cited.
    expect(gpaSection).toMatch(
      /<th scope="row"[^>]*>Fall 1996<\/th><td[^>]*>3\.35<a class="term-cite" href="#gpa-term-1072"/,
    );
    expect(gpaSection).toMatch(
      /<li id="gpa-term-1072"[^>]*>[\s\S]*?aria-label="GPA: \(4 × 4\.0 \+ 2 × 3\.5 \+ 2 × 3\.0 \+ 1 × 2\.5 \+ 1 × 2\.0 \+ 0 × 1\.0 \+ 0 × 0\) divided by 10 equals 3\.35">[\s\S]*?<mn class="math-result">3\.35<\/mn>/,
    );
  });

  it("scopes Grade distribution multi-term citations to the active timeframe while GPA by term lists all terms", async () => {
    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {
        gpaSeries: threeTermSeries,
        cumulativeGpaSeries: threeTermSeries,
        termSources: sampleSources,
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "url",
      },
    );

    const gpaIdx = html.indexOf('id="gpa-by-term"');
    expect(gpaIdx).toBeGreaterThan(0);
    const gradeSection = html.slice(0, gpaIdx);
    const gpaSection = html.slice(gpaIdx);

    expect(gradeSection).toContain("2 semester reports");
    expect(gradeSection).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(gradeSection).toContain('href="/sources/pdf/1252.pdf#page=290"');
    expect(gradeSection).not.toContain('href="/sources/pdf/1072.pdf#page=42"');

    expect(gpaSection).toContain("3 semester reports");
    expect(gpaSection).toContain('href="/sources/pdf/1072.pdf#page=42"');
  });
});

describe("CoursePage subject baseline comparison", () => {
  const subjectCounts: GradeCounts = {
    A: 50,
    AB: 20,
    B: 15,
    BC: 5,
    C: 5,
    D: 3,
    F: 2,
  };
  const compSciSubject: Subject = {
    code: "266",
    name: "Computer Sciences",
    abbreviation: "COMP SCI",
    graded: 1000,
    averageGraded: 100,
    gpa: 3.2,
  };
  const subjectBaseline: SubjectView = {
    subject: compSciSubject,
    grades: { kind: "graded", counts: subjectCounts },
    range: { first: fall1996, last: spring2026 },
    gpaSeries: [
      { kind: "graded", term: fall1996, counts: subjectCounts },
      { kind: "graded", term: fall, counts: subjectCounts },
      { kind: "graded", term: spring2026, counts: subjectCounts },
    ],
    courses: { items: [], total: 0 },
    courseRows: [],
  };

  it("shows a quiet opt-in vs. COMP SCI toggle when unfiltered, and hides it when an instructor or term is selected", async () => {
    const defaultHtml = await render({
      instructorId: undefined,
      termCode: undefined,
    });
    expect(defaultHtml).toContain("vs. COMP SCI");
    expect(defaultHtml).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?baseline=subject"',
    );
    expect(defaultHtml).toContain("vs. COMP SCI average");
    expect(defaultHtml).not.toContain("COMP SCI 577 vs. COMP SCI average");

    const filteredHtml = await render({
      instructorId: "001",
      termCode: undefined,
    });
    expect(filteredHtml).not.toContain("vs. COMP SCI");
    expect(filteredHtml).not.toContain("baseline=subject");
  });

  it("offers vs. Last 5 yrs on All time when older history exists and overlays paired series when active", async () => {
    const series = [
      { kind: "graded", term: fall1996, counts },
      { kind: "graded", term: fall, counts },
      { kind: "graded", term: spring2026, counts },
    ] as const;

    const inactive = await render(
      { instructorId: undefined, termCode: undefined },
      {
        gpaSeries: series,
        cumulativeGpaSeries: series,
        range: { first: fall1996, last: spring2026 },
      },
      { latestTermCode: spring2026.code },
    );
    expect(inactive).toContain("vs. Last 5 yrs");
    expect(inactive).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?baseline=5y"',
    );
    expect(inactive).not.toContain("All time vs. Last 5 yrs");

    const active = await render(
      { instructorId: undefined, termCode: undefined },
      {
        gpaSeries: series,
        cumulativeGpaSeries: series,
        range: { first: fall1996, last: spring2026 },
      },
      { latestTermCode: spring2026.code, baseline: "5y" },
    );
    expect(active).toContain("All time vs. Last 5 yrs");
    expect(active).toContain("All time · ");
    expect(active).toContain("Last 5 yrs · ");
    expect(active).toContain('aria-label="Hide last 5 years overlay"');
    // A line under the chart gives the terms each series counts.
    expect(active).toContain(
      "Last 5 yrs: this course&#39;s A to F grades, Fall 2024 to Spring 2026. All time: Fall 1996 to Spring 2026.",
    );
  });

  it("overlays the parent subject average against the course when subjectBaseline is provided", async () => {
    const html = await render(
      { instructorId: undefined, termCode: undefined },
      {},
      { subjectBaseline },
    );
    expect(html).toContain("COMP SCI 577 vs. COMP SCI average");
    expect(html).toContain("COMP SCI average · ");
    expect(html).toContain("COMP SCI 577 · ");
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('aria-label="Hide COMP SCI average"');
    expect(html).toContain('href="/courses/gxsj/introduction-to-algorithms"');
    // The average's name links to its subject, and a line under the chart
    // says what it counts.
    expect(html).toMatch(
      /<a class="legend-link[^"]*" href="\/subjects\/266\/computer-sciences">COMP SCI average<\/a>/,
    );
    expect(html).toContain(
      "COMP SCI average: every A to F grade in COMP SCI courses, Fall 1996 to Spring 2026, including this course&#39;s.",
    );
  });

  it("preserves active timeframe URL params in the baseline toggle link", async () => {
    const series = [
      { kind: "graded", term: fall1996, counts },
      { kind: "graded", term: fall, counts },
      { kind: "graded", term: spring2026, counts },
    ] as const;

    const inactive = await render(
      { instructorId: undefined, termCode: undefined },
      {
        gpaSeries: series,
        cumulativeGpaSeries: series,
        range: { first: fall1996, last: spring2026 },
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "url",
      },
    );
    expect(inactive).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?range=5y&amp;baseline=subject"',
    );

    const active = await render(
      { instructorId: undefined, termCode: undefined },
      {
        gpaSeries: series,
        cumulativeGpaSeries: series,
        range: { first: fall1996, last: spring2026 },
      },
      {
        latestTermCode: spring2026.code,
        timeframe: { kind: "preset", preset: "5y" },
        timeframeSource: "url",
        subjectBaseline,
      },
    );
    expect(active).toContain("COMP SCI 577 vs. COMP SCI average");
    expect(active).toContain("Filtered to Last 5 yrs");
    expect(active).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?range=5y"',
    );
  });
});

describe("CoursePage grades outside A to F comparison scope", () => {
  const cumulativeNonLetter = nonLetterFromCounts({
    S: 300,
    U: 20,
    CR: 10,
    N: 2,
    P: 15,
    I: 10,
    NW: 10,
    NR: 5,
    Other: 0,
  });
  const termNonLetter = nonLetterFromCounts({
    S: 10,
    U: 0,
    CR: 0,
    N: 0,
    P: 0,
    I: 2,
    NW: 0,
    NR: 0,
    Other: 0,
  });

  it("labels the active term series and includes all semesters in the expanded breakdown during a term comparison", async () => {
    const courseGrades: CourseGrades = {
      total: { kind: "graded", counts },
      totalNonLetter: cumulativeNonLetter,
      offerings: [
        {
          termCode: fall.code,
          grades: { kind: "graded", counts },
          nonLetter: termNonLetter,
          sections: [],
        },
      ],
      instructors: new Map(),
    };
    const html = await render(
      { instructorId: undefined, termCode: 1252 },
      {},
      { courseGrades },
    );
    expect(html).toContain("12 grades outside A to F (Fall 2024)");
    expect(html).toMatch(/class="scope-name[^"]*">Fall 2024<\/span>/);
    expect(html).toMatch(/class="scope-name[^"]*">All semesters<\/span>/);
  });

  it("falls back to labeling all semesters when the selected term has no grades outside A to F", async () => {
    const courseGrades: CourseGrades = {
      total: { kind: "graded", counts },
      totalNonLetter: cumulativeNonLetter,
      offerings: [
        {
          termCode: fall.code,
          grades: { kind: "graded", counts },
          nonLetter: noNonLetterGrades,
          sections: [],
        },
      ],
      instructors: new Map(),
    };
    const html = await render(
      { instructorId: undefined, termCode: 1252 },
      {},
      { courseGrades },
    );
    expect(html).toContain("372 grades outside A to F (All semesters)");
    expect(html).toMatch(/class="scope-name[^"]*">All semesters<\/span>/);
  });
});

describe("CoursePage enrollment history", () => {
  const allTerms = { instructorId: undefined, termCode: undefined };
  it("shows nothing about enrollment without enrollment data", async () => {
    const html = await render(allTerms);
    expect(html).not.toContain("enrollment-history");
    expect(html).not.toContain("Students enrolled each term");
  });

  it("shows the chart below the grades when given the data", async () => {
    const html = await render(
      allTerms,
      {},
      {
        enrollment: [{ term: fall, students: 321, soFar: false }],
      },
    );
    expect(html).toMatch(/<section class="enrollment-history"/);
    expect(html.indexOf("enrollment-history")).toBeGreaterThan(
      html.indexOf('id="grade-chart"'),
    );
  });
});

describe("CoursePage requisites", () => {
  const allTerms = { instructorId: undefined, termCode: undefined };
  it("shows nothing without the flag's data", async () => {
    const html = await render(allTerms);
    expect(html).not.toContain("course-requisites");
  });

  const requisites: GuideRequisites = {
    kind: "stated",
    text: "Sophomore standing",
    citation: undefined,
  };
  const at = (html: string) => html.indexOf("data-course-requisites=");

  it("shows the section after the grades and before enrollment", async () => {
    const html = await render(
      allTerms,
      { hasPrerequisitesPage: true },
      {
        requisites,
        enrollment: [{ term: fall, students: 321, soFar: false }],
      },
    );
    expect(at(html)).toBeGreaterThan(html.indexOf('id="grade-chart"'));
    expect(at(html)).toBeLessThan(html.indexOf("data-enrollment-history"));
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms/prerequisites"',
    );
  });

  it("shows it with no link when the course has no requisites page", async () => {
    const html = await render(allTerms, {}, { requisites });
    expect(at(html)).toBeGreaterThan(0);
    expect(html).not.toContain("data-course-requisites-all");
  });

  it("shows it on a course with no grades yet", async () => {
    const html = await render(
      allTerms,
      {
        cumulative: { kind: "none" },
        grades: { kind: "none" },
        range: undefined,
        gpaSeries: [],
        cumulativeGpaSeries: [],
        hasPrerequisitesPage: true,
      },
      { requisites },
    );
    expect(html).toContain('class="no-grades"');
    expect(at(html)).toBeGreaterThan(0);
    expect(html).toContain("data-course-requisites-all");
  });
});

describe("CoursePage course tags", () => {
  const enrollmentRank: EnrollmentRank = {
    rank: 4,
    tied: false,
    students: 2394,
    academicYear: "2025-26",
    url: "https://uwmadison.box.com/s/example",
    archiveUrl: "https://example.org/dapir.xlsx",
  };
  const designations: CatalogDesignations = {
    catalogCode: "COMP SCI 577",
    academicYear: "2026-27",
    archiveUrl:
      "https://github.com/Madgrades/madgrades-pdf-archive/releases/download/archive-assets/1e291db01da04bd7acd3366d1d71d2b03ea67ad45e1cf4d101f85513638e2b5c.pdf",
    page: 811,
    designations: [
      {
        category: "Level",
        value: "Advanced",
        someSections: false,
        slug: undefined,
      },
    ],
  };
  const unfiltered = { instructorId: undefined, termCode: undefined };

  it("adds nothing, not even CSS, when neither tag is shown", async () => {
    const html = await render(unfiltered);
    expect(html).not.toContain('class="course-tag');
    expect(html).not.toContain(".course-tag-rank{");
    expect(html).not.toContain("data-enrollment-rank");
    expect(html).not.toContain("data-catalog-tags");
  });

  it("puts both tags under the grade chart, the rank first, with their CSS once", async () => {
    const html = await render(unfiltered, {}, { enrollmentRank, designations });
    const heading = headingOf(html);
    // Nothing new above the GPA: the top screen is the name, GPA and chart.
    expect(heading).not.toContain("data-enrollment-rank");
    expect(heading).not.toContain("data-catalog-tags");
    const chart = html.indexOf('id="grade-chart"');
    expect(chart).toBeLessThan(html.indexOf("data-enrollment-rank"));
    expect(html.indexOf("data-enrollment-rank")).toBeLessThan(
      html.indexOf("data-catalog-tags"),
    );
    expect(html.match(/\.course-tag-rank\{/g)).toHaveLength(1);
  });

  it("shows both tags under the no-grades note on a course without grades", async () => {
    const html = await render(
      unfiltered,
      {
        cumulative: { kind: "none" },
        grades: { kind: "none" },
        range: undefined,
        gpaSeries: [],
        cumulativeGpaSeries: [],
      },
      { enrollmentRank, designations },
    );
    const note = html.indexOf('class="no-grades"');
    expect(note).toBeGreaterThan(-1);
    expect(html).not.toContain('id="grade-chart"');
    expect(note).toBeLessThan(html.indexOf("data-enrollment-rank"));
    expect(html.indexOf("data-enrollment-rank")).toBeLessThan(
      html.indexOf("data-catalog-tags"),
    );
    expect(html.match(/\.course-tag-rank\{/g)).toHaveLength(1);
  });

  it("adds nothing to a course without grades when neither tag is shown", async () => {
    const html = await render(unfiltered, {
      cumulative: { kind: "none" },
      grades: { kind: "none" },
      range: undefined,
      gpaSeries: [],
      cumulativeGpaSeries: [],
    });
    expect(html).toContain('class="no-grades"');
    expect(html).not.toContain('class="course-tag');
    expect(html).not.toContain(".course-tag-rank{");
  });
});
