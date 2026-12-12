import { getContainerRenderer } from "@astrojs/preact/container-renderer";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { describe, expect, it } from "vitest";
import type { Course, Subject } from "../../../domain/course/course.ts";
import type { CourseView } from "../../../domain/course/course-view.ts";
import type { GradeCounts } from "../../../domain/grades/grades.ts";
import type { CoursePageData } from "../load-course.ts";
import CourseComparison from "./course-comparison.astro";

type Ready = Extract<CoursePageData, { kind: "ready" }>;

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
  [
    "600",
    {
      code: "600",
      name: "Mathematics",
      abbreviation: "MATH",
      graded: 1000,
      averageGraded: 100,
      gpa: 3.1,
    },
  ],
]);

function makeCourse(
  overrides: Partial<Course> & Pick<Course, "id" | "code" | "title">,
): Course {
  return {
    number: "577",
    subjectCodes: ["266"],
    graded: 10,
    averageGraded: 10,
    gpa: 3.5,
    ...overrides,
  };
}

function makeView(
  counts: GradeCounts,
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
    selection: { instructorId: undefined, termCode: undefined },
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

const first: Ready = {
  kind: "ready",
  course: makeCourse({
    id: "c1",
    code: "gxsj",
    number: "577",
    subjectCodes: ["266"],
    title: "Introduction to Algorithms",
  }),
  subjects,
  view: makeView({ A: 4, AB: 2, B: 2, BC: 1, C: 1, D: 0, F: 0 }),
};

const second: Ready = {
  kind: "ready",
  course: makeCourse({
    id: "c2",
    code: "gmup",
    number: "340",
    subjectCodes: ["600"],
    title: "Elementary Matrix and Linear Algebra",
  }),
  subjects,
  view: makeView(
    { A: 2, AB: 2, B: 4, BC: 1, C: 1, D: 0, F: 0 },
    {
      latestSubjectCodes: ["600"],
      hasPrerequisitesPage: false,
      selection: { instructorId: undefined, termCode: 1252 },
    },
  ),
};

async function render(a: Ready, b: Ready) {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(CourseComparison, {
    props: { first: a, second: b },
  });
}

describe("CourseComparison", () => {
  it("renders summary cards with GPA scale, chart cards, and per-course filters", async () => {
    const html = await render(first, second);
    expect(html).toContain("Compare courses");
    expect(html).toContain("Swap courses");
    expect(html).toContain(
      'href="/courses/gmup/elementary-matrix-and-linear-algebra?termCode=1252&amp;compareWith=gxsj"',
    );
    expect(html).toContain("Open in shortlist");
    expect(html).toContain('href="/shortlist?courses=gxsj%2Cgmup"');
    expect(html).toContain("Copy link");
    expect(html).toContain("Remove comparison");
    expect(html).toContain('href="/courses/gxsj/introduction-to-algorithms"');
    expect(html).toContain("Introduction to Algorithms");
    expect(html).toContain("Elementary Matrix and Linear Algebra");
    expect(html).toContain("COMP SCI 577");
    expect(html).toContain("MATH 340");
    // Term notes come from each term's grades, not the API's option GPA.
    expect(html).toContain('<option value="1254" data-note="3.35">');
    expect(html).toContain("3.15");
    expect(html).toContain("Avg GPA");
    // Each course's GPA goes through ui/gpa-value with its own Sources block.
    expect(html).toMatch(
      /<span class="numeral big[^"]*" data-sources="#sources-course-1">3\.35<\/span>/,
    );
    expect(html).toMatch(
      /<span class="numeral big[^"]*" data-sources="#sources-course-2">3\.15<\/span>/,
    );
    expect(html).toContain("between B and AB");
    expect(html).toContain("10 grades");
    expect(html).toContain('href="/search?compareWith=gmup&amp;replacing=1"');
    expect(html).toContain('href="/search?compareWith=gxsj&amp;replacing=2"');
    expect(html).toContain('data-compare-mode="replace-first"');
    expect(html).toContain('data-compare-mode="replace-second"');
    expect(html).toContain("Grade distribution");
    expect(html).toContain('id="grade-chart"');
    expect(html).toContain("Download PNG");
    expect(html).toContain("GPA by term");
    expect(html).toContain('name="instructorId"');
    expect(html).toContain('name="course2InstructorId"');
    expect(html).toContain('name="termCode"');
    expect(html).toContain('name="course2TermCode"');
    expect(html).toContain("Reset");
  });

  it("gives each course's GPA a † to its own labelled calculation and reports, the second with its term filter", async () => {
    const source = (termCode: number) => ({
      termCode,
      pdfPageStart: 10,
      pdfPageEnd: 10,
      cleanCsvLineStart: 2,
      cleanCsvLineEnd: 3,
      rawCsvLineStart: 4,
      rawCsvLineEnd: 5,
      pdfUrl: `https://example.test/${String(termCode)}.pdf`,
      cleanCsvUrl: `https://example.test/${String(termCode)}.csv#L2-L3`,
      rawCsvUrl: `https://example.test/raw/${String(termCode)}.csv`,
    });
    const html = await render(
      {
        ...first,
        view: { ...first.view, termSources: [source(1252), source(1254)] },
      },
      {
        ...second,
        view: { ...second.view, termSources: [source(1252), source(1254)] },
      },
    );
    // Both summary card GPAs and both legend GPAs link to their calculation.
    expect(html.match(/href="#sources-course-1"/g)).toHaveLength(2);
    expect(html.match(/href="#sources-course-2"/g)).toHaveLength(2);
    expect(html).toContain('data-report-code="gxsj"');
    expect(html).toContain('data-report-code="gmup"');

    const sources =
      /<details id="sources"[\s\S]*?<\/details>/.exec(html)?.[0] ?? "";
    const firstBlock =
      /id="sources-course-1"[\s\S]*?(?=id="sources-course-2")/.exec(
        sources,
      )?.[0] ?? "";
    const secondBlock =
      /id="sources-course-2"[\s\S]*$/.exec(sources)?.[0] ?? "";
    expect(firstBlock).toContain(
      "GPA calculation (Introduction to Algorithms: All instructors, Fall 2024 to Spring 2025)",
    );
    expect(firstBlock).toContain('<mn class="math-result">3.35</mn>');
    expect(firstBlock).toContain("/sources/pdf/1252.pdf");
    expect(firstBlock).toContain("/sources/pdf/1254.pdf");
    expect(secondBlock).toContain(
      "GPA calculation (Elementary Matrix and Linear Algebra: Fall 2024",
    );
    expect(secondBlock).toContain('<mn class="math-result">3.15</mn>');
    expect(secondBlock).toContain("/sources/pdf/1252.pdf");
    expect(secondBlock).not.toContain("/sources/pdf/1254.pdf");
  });

  it("cites each course's reports under both charts, with a report control naming it", async () => {
    const source = (termCode: number) => ({
      termCode,
      pdfPageStart: 10,
      pdfPageEnd: 10,
      cleanCsvLineStart: 2,
      cleanCsvLineEnd: 3,
      rawCsvLineStart: 4,
      rawCsvLineEnd: 5,
      pdfUrl: `https://example.test/${String(termCode)}.pdf`,
      cleanCsvUrl: `https://example.test/${String(termCode)}.csv#L2-L3`,
      rawCsvUrl: `https://example.test/raw/${String(termCode)}.csv`,
    });
    const html = await render(
      {
        ...first,
        view: { ...first.view, termSources: [source(1252), source(1254)] },
      },
      {
        ...second,
        view: { ...second.view, termSources: [source(1252), source(1254)] },
      },
    );
    const cardFooters = html.slice(
      html.indexOf('id="grade-chart"'),
      html.indexOf('<details id="sources"'),
    );
    // Two per card: COMP SCI 577's two terms, MATH 340's filtered term.
    expect(cardFooters.match(/class="scope">COMP SCI 577</g)).toHaveLength(2);
    expect(cardFooters.match(/class="scope">MATH 340</g)).toHaveLength(2);
    expect(cardFooters.match(/2 semester reports/g)).toHaveLength(2);
    expect(cardFooters.match(/1 semester report\b/g)).toHaveLength(2);
    expect(cardFooters.match(/data-issue-report="email"/g)).toHaveLength(4);
    expect(cardFooters).toContain(
      encodeURIComponent("COMP SCI 577: Introduction to Algorithms"),
    );
    expect(cardFooters).toContain(
      encodeURIComponent("MATH 340: Elementary Matrix and Linear Algebra"),
    );
  });

  it("says when the two courses cover different years, and only then", async () => {
    const same = await render(first, second);
    expect(same).not.toContain("data-different-years");
    const older: Ready = {
      ...second,
      view: {
        ...second.view,
        range: {
          first: { code: 972, season: "fall", year: 1996, label: "Fall 1996" },
          last: spring,
        },
      },
    };
    const html = await render(first, older);
    expect(html).toContain(
      "These cover different years: COMP SCI 577 from Fall 2024 to Spring 2025, MATH 340 from Fall 1996 to Spring 2025.",
    );
    // Below the grade chart, so the chart stays on the first screen, and
    // above the GPA chart's card.
    expect(html.indexOf("data-different-years")).toBeGreaterThan(
      html.indexOf('id="grade-chart"'),
    );
    expect(html.indexOf("data-different-years")).toBeLessThan(
      html.indexOf("GPA by term"),
    );
  });

  it("handles a selection with no grades without throwing", async () => {
    const ungraded: Ready = {
      ...second,
      view: {
        ...second.view,
        grades: { kind: "none" },
        range: undefined,
        gpaSeries: [],
      },
    };
    const html = await render(first, ungraded);
    expect(html).toContain("No grades");
    expect(html).toContain('id="grade-chart"');
  });
});
