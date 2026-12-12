import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { Subject } from "../../../domain/course/course.ts";
import type {
  InstructorOffering,
  InstructorTimeline,
} from "../../../domain/instructor/instructor-timeline.ts";
import type { InstructorView } from "../../../domain/instructor/instructor-view.ts";
import type { Term } from "../../../domain/terms/term.ts";
import type {
  Timeframe,
  TimeframeSource,
} from "../../../domain/terms/timeframe.ts";
import InstructorPage from "./instructor-page.astro";

const counts = { A: 3, AB: 0, B: 1, BC: 0, C: 0, D: 0, F: 0 };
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
      graded: 0,
      averageGraded: 0,
      gpa: undefined,
    },
  ],
]);
const course = {
  number: "577",
  subjectCodes: ["266"],
  title: "Introduction to Algorithms",
  graded: 4,
  averageGraded: 4,
  gpa: 3.75,
};
const view: InstructorView = {
  instructor: {
    id: "7",
    code: "vzghw",
    name: "MARC RENAULT",
    graded: 4,
    averageGraded: 4,
    gpa: 3.75,
  },
  grades: { kind: "graded", counts },
  range: { first: fall, last: spring },
  gpaSeries: [
    { kind: "graded", term: fall, counts },
    { kind: "graded", term: spring, counts },
  ],
  courses: [
    {
      course: { ...course, id: "c1", code: "aaaa" },
      grades: { kind: "graded", counts },
      years: { first: 2024, last: 2025 },
    },
    {
      course: {
        ...course,
        id: "c2",
        code: "bbbb",
        number: "699",
        title: "Directed Study",
      },
      grades: { kind: "none" },
      years: { first: 2025, last: 2025 },
    },
  ],
};

async function render(props: {
  view: InstructorView;
  timeline?: InstructorTimeline;
  offerings?: readonly InstructorOffering[];
  terms?: ReadonlyMap<number, Term>;
  latestTermCode?: number;
  timeframe?: Timeframe;
  timeframeSource?: TimeframeSource;
}) {
  const container = await AstroContainer.create();
  return container.renderToString(InstructorPage, {
    props: { ...props, subjects },
  });
}

describe("InstructorPage", () => {
  it("shows the instructor's terms, courses taught, bottom grade distribution, and sources", async () => {
    const html = await render({ view });
    expect(html).toContain("<h1");
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toMatch(/href="\/instructors"[^>]*>Instructors<\/a>/);
    expect(html).toContain("MARC RENAULT");
    expect(html).toContain("Fall 2024 to Spring 2025");
    expect(html).toContain("MARC RENAULT: all courses");
    expect(html).toContain('id="overall-grades"');
    expect(html).toContain('id="sources"');
    expect(html).toContain("<math");
    expect(html.indexOf("Courses taught")).toBeLessThan(
      html.indexOf('id="overall-grades"'),
    );
    expect(html.indexOf('id="overall-grades"')).toBeLessThan(
      html.indexOf('id="sources"'),
    );
    expect(html).not.toContain("GPA by term");
    expect(html).not.toContain("GPA 3.750");
    expect(html).not.toContain("No A to F grades");
    // Each course links to its page narrowed to the instructor.
    expect(html).toContain(
      'href="/courses/aaaa/introduction-to-algorithms?instructorId=7"',
    );
    expect(html).toContain("COMP SCI 577");
    // With the 4 grades its faded spark rests on (#724).
    expect(html).toContain("2024 to 2025, only 4 grades");
    expect(html).toContain("2025");
    expect(html).toMatch(/class="grade-spark few\b/);
  });

  it("lists courses even when no grades were reported", async () => {
    const html = await render({
      view: {
        ...view,
        grades: { kind: "none" },
        range: undefined,
        gpaSeries: [],
        courses: view.courses.slice(1),
      },
    });
    expect(html).not.toContain("GPA by term");
    expect(html).not.toContain("No A to F grades");
    expect(html).toContain("Directed Study");
    expect(html).toContain("2025");
  });

  it("names an instructor without a name", async () => {
    const html = await render({
      view: { ...view, instructor: { ...view.instructor, name: "" } },
    });
    expect(html).toContain("(Unknown name)");
  });

  it("renders the teaching timeline when provided", async () => {
    const firstCourse = view.courses[0];
    expect(firstCourse).toBeDefined();
    if (firstCourse === undefined) {
      return;
    }
    const html = await render({
      view,
      timeline: {
        terms: [spring, fall],
        rows: [
          {
            course: firstCourse,
            cells: new Map([[spring.code, { term: spring, sectionCount: 1 }]]),
          },
        ],
      },
    });
    expect(html).toContain("Teaching timeline");
    expect(html).toContain(
      'href="/courses/aaaa/introduction-to-algorithms?instructorId=7&amp;termCode=1254"',
    );
  });

  it("omits the Courses taught toggle when there are 10 or fewer courses", async () => {
    const courses = Array.from({ length: 10 }, (_, i) => ({
      course: {
        ...course,
        id: `c${String(i)}`,
        code: `code${String(i)}`,
        number: String(300 + i),
        title: `Course ${String(i + 1)}`,
      },
      grades: { kind: "graded" as const, counts },
      years: { first: 2024, last: 2025 },
    }));
    const html = await render({ view: { ...view, courses } });
    expect(html).not.toContain('id="ip-courses-expand-all"');
    expect(html).not.toContain("Show all");
    expect(html).not.toContain("Show fewer");
  });

  it("renders the Courses taught collapse and expand toggle when there are more than 10 courses", async () => {
    const courses = Array.from({ length: 11 }, (_, i) => ({
      course: {
        ...course,
        id: `c${String(i)}`,
        code: `code${String(i)}`,
        number: String(300 + i),
        title: `Course ${String(i + 1)}`,
      },
      grades: { kind: "graded" as const, counts },
      years: { first: 2024, last: 2025 },
    }));
    const html = await render({ view: { ...view, courses } });
    expect(html).toContain('id="ip-courses-expand-all"');
    expect(html).toContain('for="ip-courses-expand-all"');
    expect(html).toContain("Show all 11 courses");
    expect(html).toContain("Show fewer");
    expect(html).toContain("Course 11");
  });

  it("renders the inline timeframe popover and scopes to Last 5 yrs", async () => {
    const html = await render({
      view,
      latestTermCode: 1264,
      timeframe: { kind: "preset", preset: "5y" },
      timeframeSource: "url",
    });
    expect(html).toContain("data-timeframe-popover");
    expect(html).toContain("Last 5 yrs");
    expect(html).toContain("Applies across the site.");
    expect(html).toContain(
      'href="/courses/aaaa/introduction-to-algorithms?instructorId=7&amp;range=5y"',
    );
  });

  it("falls back to all time with a notice when the instructor has no grades in the window", async () => {
    const oldTerm: Term = {
      code: 1182,
      season: "fall",
      year: 2017,
      label: "Fall 2017",
    };
    const html = await render({
      view: {
        ...view,
        range: { first: oldTerm, last: oldTerm },
        gpaSeries: [{ kind: "graded", term: oldTerm, counts }],
      },
      latestTermCode: 1264,
      timeframe: { kind: "preset", preset: "5y" },
    });
    expect(html).toContain("All time");
    expect(html).toContain("Last taught Fall 2017, so this shows all years.");
  });
});
