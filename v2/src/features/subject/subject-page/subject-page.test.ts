import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { Course, Subject } from "../../../domain/course/course.ts";
import type { WhereToStart } from "../../../domain/prerequisites/starting-course.ts";
import type { SubjectEnrollment } from "../../../domain/subject/subject-enrollment.ts";
import type { SubjectView } from "../../../domain/subject/subject-view.ts";
import type { Term } from "../../../domain/terms/term.ts";
import type {
  Timeframe,
  TimeframeSource,
} from "../../../domain/terms/timeframe.ts";
import { withLocale } from "../../../i18n/i18n.ts";
import type { SubjectQuery } from "../subject-query.ts";
import SubjectPage from "./subject-page.astro";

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
const subject: Subject = {
  code: "266",
  name: "Computer Sciences",
  abbreviation: "COMP SCI",
  graded: 4,
  averageGraded: 4,
  gpa: 3.75,
};
const subjects = new Map<string, Subject>([["266", subject]]);
const introCourse: Course = {
  id: "c0",
  code: "bbbb",
  number: "100",
  subjectCodes: ["266"],
  title: "Programming Fundamentals",
  graded: 500,
  averageGraded: 100,
  gpa: 3.12,
};
const algoCourse: Course = {
  id: "c1",
  code: "aaaa",
  number: "577",
  subjectCodes: ["266"],
  title: "Introduction to Algorithms",
  graded: 1234,
  averageGraded: 41.5,
  gpa: 3.25,
};
const view: SubjectView = {
  subject,
  grades: { kind: "graded", counts },
  range: { first: fall, last: spring },
  gpaSeries: [
    { kind: "graded", term: fall, counts },
    { kind: "graded", term: spring, counts },
  ],
  courses: { items: [algoCourse, introCourse], total: 2 },
  courseRows: [
    {
      course: algoCourse,
      codes: ["COMP SCI 577"],
      cues: {
        grades: { kind: "graded", counts },
        lastTerm: spring,
        recentTerms: [fall, spring],
        gradedPerYear: 420,
      },
    },
    {
      course: introCourse,
      codes: ["COMP SCI 100"],
      cues: {
        grades: { kind: "graded", counts },
        lastTerm: fall,
        recentTerms: [fall],
        gradedPerYear: 210,
      },
    },
  ],
};
const query: SubjectQuery = {
  page: 1,
  sort: "gpa_total",
  order: "desc",
  levels: [],
  start: false,
};

async function render(props: {
  view: SubjectView;
  query?: SubjectQuery;
  latestTermCode?: number;
  timeframe?: Timeframe;
  timeframeSource?: TimeframeSource;
  enrollment?: SubjectEnrollment;
  whereToStart?: WhereToStart;
}) {
  const container = await AstroContainer.create();
  return container.renderToString(SubjectPage, {
    props: { query, ...props, subjects },
  });
}

const introStart = {
  code: introCourse.code,
  title: introCourse.title,
  codes: ["COMP SCI 100"],
  grades: { kind: "none" },
  requisites: "Satisfied Quantitative Reasoning (QR) A",
} as const;
const algoStart = {
  code: algoCourse.code,
  title: algoCourse.title,
  codes: ["COMP SCI 577"],
  grades: { kind: "none" },
  requisites: "MATH 217 or 221",
} as const;
const whereToStart: WhereToStart = {
  starting: [introStart],
  afterAnother: [algoStart],
  laterSemesters: false,
  source: undefined,
};
/** `html` without the classes Astro scopes styles by. */
const plainSpans = (html: string) => html.replaceAll(/ class="astro-\w+"/g, "");
const noCourseHeading = "No specific course needed first";
const anotherFirstHeading = "Placement or other courses needed first";

describe("SubjectPage's Where to start chip", () => {
  it("leaves the default list unchanged, with only a chip added", async () => {
    const plain = await render({ view });
    const html = await render({ view, whereToStart });
    expect(html).toMatch(
      /data-where-to-start-chip[^>]*>\s*<span[^>]*>Where to start<\/span>/,
    );
    expect(html).toContain(
      'href="/subjects/266/computer-sciences?start=1#courses"',
    );
    // Nothing above or in the list: no section, no line, no row markers.
    expect(html).not.toContain("data-where-to-start=");
    expect(html).not.toContain(noCourseHeading);
    const list = (page: string) =>
      page.slice(page.indexOf('class="levels"'), page.indexOf("gpa-by-term"));
    expect(list(html)).toBe(list(plain));
  });

  it("narrows the list to two groups, each card with its requisites", async () => {
    const html = await render({
      view,
      whereToStart,
      query: { ...query, start: true },
    });
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("2 courses");
    expect(html).toContain("Clear (1)");
    // Each heading, then its course, then that course's requisites.
    const order = [
      noCourseHeading,
      "Programming Fundamentals",
      'Requisites: <span lang="en">Satisfied Quantitative Reasoning (QR) A</span>',
      anotherFirstHeading,
      "Introduction to Algorithms",
      'Requisites: <span lang="en">MATH 217 or 221</span>',
    ].map((text) => plainSpans(html).indexOf(text));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // Tapping it again, or another chip, leaves it.
    expect(html).toContain('href="/subjects/266/computer-sciences#courses"');
    expect(html).not.toContain("start=1&amp;");
  });

  it.each([
    ["a level", { levels: ["100"] }],
    ["a term", { termCode: spring.code }],
    ["a season", { season: "fall" }],
  ] as const)(
    "is the only chip on when a link also names %s",
    async (_, filter) => {
      const html = await render({
        view,
        whereToStart,
        query: { ...query, ...filter, start: true },
      });
      expect(html.match(/class="chip filter-chip active\b/g)).toHaveLength(1);
      expect(html).toMatch(/aria-current="true"[^>]*data-where-to-start-chip/);
      expect(html).toContain("Clear (1)");
      expect(html).toContain("2 courses");
      // Another chip leaves the list with only its own filter.
      expect(html).toContain("?levels=100#courses");
    },
  );

  it("speaks to a student who knows the language only when api-v2 says it goes on", async () => {
    const start = { ...query, start: true };
    const line = "Already know a language listed here?";
    expect(await render({ view, whereToStart, query: start })).not.toContain(
      line,
    );
    expect(
      await render({
        view,
        whereToStart: { ...whereToStart, laterSemesters: true },
        query: start,
      }),
    ).toContain(line);
  });

  it("marks the catalog's words as English on a page in another language", async () => {
    const html = await withLocale("es", () =>
      render({ view, whereToStart, query: { ...query, start: true } }),
    );
    expect(plainSpans(html)).toContain(
      'Requisitos: <span lang="en">MATH 217 or 221</span>',
    );
  });

  it("says 'None' in the page's language", async () => {
    const starting = [{ ...introStart, requisites: "None" }];
    const html = await withLocale("es", () =>
      render({
        view,
        whereToStart: { ...whereToStart, starting },
        query: { ...query, start: true },
      }),
    );
    expect(html).toContain("Requisitos: Ninguno");
  });

  it.each([
    [
      "placement or other courses",
      { starting: [], afterAnother: [algoStart] },
      anotherFirstHeading,
      noCourseHeading,
    ],
    [
      "no specific course",
      { starting: [introStart], afterAnother: [] },
      noCourseHeading,
      anotherFirstHeading,
    ],
  ])(
    "leaves out the empty group's heading when all need %s",
    async (_, groups, shown, hidden) => {
      const html = await render({
        view,
        whereToStart: { ...whereToStart, ...groups },
        query: { ...query, start: true },
      });
      expect(html).toContain("1 course");
      expect(html).toContain(shown);
      expect(html).not.toContain(hidden);
    },
  );

  it("offers nothing when no course qualifies", async () => {
    const none = { ...whereToStart, starting: [], afterAnother: [] };
    const start = { ...query, start: true };
    const html = await render({ view, whereToStart: none, query: start });
    // A shared link shows the whole list, the same page as with Labs off.
    const catalog = (page: string) =>
      page.slice(page.indexOf('id="courses"'), page.indexOf("gpa-by-term"));
    expect(catalog(html)).toBe(catalog(await render({ view, query: start })));
    expect(html).not.toContain("data-where-to-start");
    expect(html).not.toContain("start=1");
    expect(html).toContain("Introduction to Algorithms");
    expect(html).toContain("Programming Fundamentals");
  });
});

describe("SubjectPage", () => {
  it("groups courses by level using shared course rows without row GPAs", async () => {
    const html = await render({ view });
    expect(html).toContain("<h1");
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toMatch(/href="\/subjects"[^>]*>Subjects<\/a>/);
    expect(html).toContain("Computer Sciences");
    expect(html).toContain("COMP SCI");
    expect(html).toContain("Fall 2024 to Spring 2025");
    expect(html).toContain("100-level, intro");
    expect(html).toContain("500-level");
    expect(html).toContain('href="/courses/aaaa/introduction-to-algorithms"');
    expect(html).toContain('href="/courses/bbbb/programming-fundamentals"');
    expect(html).toContain("COMP SCI 577");
    expect(html).toContain("COMP SCI 100");
    // Shared course rows render mini histograms and cues, never row GPAs.
    expect(html).toMatch(/class="grade-spark\b/);
    expect(html).not.toContain("3.12");
    expect(html).not.toContain("3.25");
    // Overall grade distribution sits above the courses list; GPA by term follows.
    expect(html).toContain("Computer Sciences: all courses");
    expect(html).toContain("Courses");
    expect(html).toContain("GPA by term");
    expect(html.indexOf('id="overall-grades"')).toBeLessThan(
      html.indexOf("100-level, intro"),
    );
    expect(html.indexOf("100-level, intro")).toBeLessThan(
      html.indexOf("GPA by term"),
    );
    expect(html).toContain('href="#sources"');
    expect(html).toContain('id="sources"');
    expect(html).toContain("<math");
    expect(html).toContain('href="/sources/pdf/1254.pdf"');
    expect(html).toContain('href="/sources/pdf/1252.pdf"');
    expect(html).not.toContain("sp-courses-expand-all");
  });

  it("filters courses to the latest offered term when the chip is active", async () => {
    const unfiltered = await render({ view });
    expect(unfiltered).toContain("Offered Spring 2025");
    expect(unfiltered).toContain(
      'href="/subjects/266/computer-sciences?term=1254#courses"',
    );
    expect(unfiltered).toContain('id="courses"');
    expect(unfiltered).toContain("Programming Fundamentals");

    const filtered = await render({
      view,
      query: { ...query, termCode: spring.code },
    });
    expect(filtered).toContain('aria-current="true"');
    expect(filtered).toContain(
      'href="/subjects/266/computer-sciences#courses"',
    );
    expect(filtered).toContain("1 course");
    expect(filtered).toContain("Clear");
    expect(filtered).toContain("Introduction to Algorithms");
    expect(filtered).not.toContain("Programming Fundamentals");
  });

  it("supports combinable level and term filter pills above the course list", async () => {
    const unfiltered = await render({ view });
    expect(unfiltered).toContain("2 courses");
    expect(unfiltered).toContain(
      'href="/subjects/266/computer-sciences?levels=100#courses"',
    );
    expect(unfiltered).toContain(
      'href="/subjects/266/computer-sciences?levels=500#courses"',
    );
    expect(unfiltered).not.toMatch(/class="clear-link\b/);

    const oneLevel = await render({
      view,
      query: { ...query, levels: ["500"] },
    });
    expect(oneLevel).toContain("1 course");
    expect(oneLevel).toContain("Introduction to Algorithms");
    expect(oneLevel).not.toContain("Programming Fundamentals");
    // Toggling 100s adds it alongside 500s; toggling term preserves levels=500.
    expect(oneLevel).toContain(
      'href="/subjects/266/computer-sciences?levels=100,500#courses"',
    );
    expect(oneLevel).toContain(
      'href="/subjects/266/computer-sciences?levels=500&amp;term=1254#courses"',
    );
    expect(oneLevel).toMatch(
      /class="clear-link\b[^"]*" href="\/subjects\/266\/computer-sciences#courses"/,
    );

    const combined = await render({
      view,
      query: { ...query, levels: ["500"], termCode: spring.code },
    });
    expect(combined).toContain("1 course");
    // Toggling term off keeps levels=500; toggling 500s off keeps term=1254.
    expect(combined).toContain(
      'href="/subjects/266/computer-sciences?levels=500#courses"',
    );
    expect(combined).toContain(
      'href="/subjects/266/computer-sciences?term=1254#courses"',
    );
    expect(combined).toContain(
      'href="/subjects/266/computer-sciences?levels=100,500&amp;term=1254#courses"',
    );
  });

  it("collapses long course lists behind a Show all N courses disclosure", async () => {
    const makeRow = (index: number, number: string) => ({
      course: {
        ...algoCourse,
        id: `c${String(index)}`,
        code: `code${String(index)}`,
        number,
        title: `Course ${number}`,
      },
      codes: [`COMP SCI ${number}`],
      cues: {
        grades: { kind: "graded" as const, counts },
        lastTerm: spring,
        recentTerms: [spring],
        gradedPerYear: 100,
      },
    });
    // 10 in 100-level, 10 in 200-level (splits at 18), 2 in 300-level (all overflow).
    const manyRows = [
      ...Array.from({ length: 10 }, (_, i) => makeRow(i, String(101 + i))),
      ...Array.from({ length: 10 }, (_, i) => makeRow(10 + i, String(201 + i))),
      ...Array.from({ length: 2 }, (_, i) => makeRow(20 + i, String(301 + i))),
    ];
    const html = await render({
      view: { ...view, courseRows: manyRows },
    });
    expect(html).toContain('id="sp-courses-expand-all"');
    expect(html).toContain("Show all 22 courses");
    expect(html).toContain("Show fewer");
    expect(html).toMatch(/class="course-list course-overflow\b/);
    expect(html).toMatch(/class="level-group level-group-overflow\b/);
  });

  describe("courses not offered lately (#780)", () => {
    const fall01 = {
      code: 1022,
      season: "fall",
      year: 2001,
      label: "Fall 2001",
    } as const;
    const oldCourse: Course = {
      ...introCourse,
      id: "c2",
      code: "cccc",
      number: "110",
      title: "Old Intro",
    };
    const oldRow = {
      course: oldCourse,
      codes: ["COMP SCI 110"],
      cues: {
        grades: { kind: "graded" as const, counts },
        lastTerm: fall01,
        recentTerms: [],
        gradedPerYear: 0,
      },
    };

    it("folds them below the list, saying when each last ran", async () => {
      const html = await render({
        view: { ...view, courseRows: [oldRow, ...view.courseRows] },
        latestTermCode: 1272,
      });
      expect(html).toMatch(/<details class="older\b[^"]*" id="older-courses"/);
      expect(html).toContain("Not offered in the last 3 years (1 course)");
      expect(html).toContain("Last taught Fall 2001");
      expect(html).not.toContain("Not offered since Fall 2001");
      // The current courses come first, the folded group after them.
      const details = html.indexOf('id="older-courses"');
      expect(html.indexOf("COMP SCI 100")).toBeLessThan(details);
      expect(html.indexOf("COMP SCI 577")).toBeLessThan(details);
      expect(html.indexOf("COMP SCI 110")).toBeGreaterThan(details);
      // The heading counts the list; the folded group counts its own.
      expect(html).toContain("2 courses");
      expect(html).not.toContain("3 courses");
    });

    it("shows a list of only older courses as usual, with a note", async () => {
      const html = await render({
        view: { ...view, courseRows: [oldRow] },
        latestTermCode: 1272,
      });
      expect(html).not.toContain('id="older-courses"');
      expect(html).toContain(
        "None of these courses have been offered since Fall 2001.",
      );
      expect(html).toContain("COMP SCI 110");
      expect(html).toContain("Last taught Fall 2001");
      expect(html).not.toContain("Not offered since");
    });

    it("adds nothing when every course ran lately", async () => {
      const html = await render({ view, latestTermCode: 1272 });
      expect(html).not.toContain('id="older-courses"');
      expect(html).not.toContain("None of these courses");
    });
  });

  it("shows an empty state when active level and term filters match no courses", async () => {
    const empty = await render({
      view,
      query: { ...query, levels: ["100"], termCode: spring.code },
    });
    expect(empty).toContain("0 courses");
    expect(empty).toContain("No courses match these filters.");
    expect(empty).toContain("Show all courses");
  });

  it("falls back cleanly when course rows have no cues", async () => {
    const html = await render({
      view: {
        ...view,
        courseRows: [{ course: algoCourse, codes: [], cues: undefined }],
      },
    });
    expect(html).toContain("COMP SCI 577");
    expect(html).toContain("Introduction to Algorithms");
    expect(html).not.toContain("Offered Spring 2025");
  });

  it("says when there are no grades", async () => {
    const html = await render({
      view: {
        ...view,
        grades: { kind: "none" },
        range: undefined,
        gpaSeries: [],
        courses: { items: [], total: 0 },
        courseRows: [],
      },
    });
    expect(html).toContain("No grades have been reported for this subject.");
    expect(html).not.toContain("GPA by term");
    expect(html).not.toContain("Overall grades");
  });

  it("scopes GPA, span, and chart labels to Last 5 yrs with inline popover", async () => {
    const html = await render({
      view,
      latestTermCode: 1264,
      timeframe: { kind: "preset", preset: "5y" },
      timeframeSource: "url",
    });
    expect(html).toContain("data-timeframe-popover");
    expect(html).toContain("Last 5 yrs Avg GPA");
    expect(html).toContain("Computer Sciences: Last 5 yrs");
    expect(html).toContain(
      'href="/subjects/266/computer-sciences?levels=100&amp;range=5y#courses"',
    );
  });

  it("falls back to all time with a notice and disables Last 5 yrs in TimeframePopover when dormant", async () => {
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
    expect(html).toContain("All-time Avg GPA");
    expect(html).toContain("Last taught Fall 2017, so this shows all years.");
    expect(html).toContain('data-timeframe-disabled="5y"');
    expect(html).toContain("No grades");
    expect(html).not.toContain('data-timeframe-disabled="10y"');
  });

  it("offers vs. Last 5 yrs on All time when older history exists and overlays paired series when active", async () => {
    const oldTerm: Term = {
      code: 1072,
      season: "fall",
      year: 1996,
      label: "Fall 1996",
    };
    const oldCounts = { A: 1, AB: 1, B: 3, BC: 2, C: 1, D: 0, F: 0 };
    const historicView: SubjectView = {
      ...view,
      grades: {
        kind: "graded",
        counts: { A: 4, AB: 1, B: 4, BC: 2, C: 1, D: 0, F: 0 },
      },
      range: { first: oldTerm, last: spring },
      gpaSeries: [
        { kind: "graded", term: oldTerm, counts: oldCounts },
        { kind: "graded", term: fall, counts },
        { kind: "graded", term: spring, counts },
      ],
    };

    const inactive = await render({
      view: historicView,
      latestTermCode: 1264,
    });
    expect(inactive).toContain("vs. Last 5 yrs");
    expect(inactive).toContain(
      'href="/subjects/266/computer-sciences?baseline=5y"',
    );
    expect(inactive).not.toContain("All time vs. Last 5 yrs");

    const active = await render({
      view: historicView,
      query: { ...query, baseline: "5y" },
      latestTermCode: 1264,
    });
    expect(active).toContain("All time vs. Last 5 yrs");
    expect(active).toContain("All time · ");
    expect(active).toContain("Last 5 yrs · ");
    expect(active).toContain('aria-current="true"');
    expect(active).toContain('aria-label="Hide last 5 years comparison"');
    expect(active).toContain('href="/subjects/266/computer-sciences"');
  });

  it("offers vs. All time when viewing a scoped timeframe and hides the toggle when history fits inside 5 years", async () => {
    const shortHistory = await render({ view, latestTermCode: 1264 });
    expect(shortHistory).not.toContain("vs. Last 5 yrs");

    const oldTerm: Term = {
      code: 1072,
      season: "fall",
      year: 1996,
      label: "Fall 1996",
    };
    const historicView: SubjectView = {
      ...view,
      range: { first: oldTerm, last: spring },
      gpaSeries: [
        { kind: "graded", term: oldTerm, counts },
        { kind: "graded", term: spring, counts },
      ],
    };

    const scopedActive = await render({
      view: historicView,
      query: { ...query, baseline: "all" },
      latestTermCode: 1264,
      timeframe: { kind: "preset", preset: "5y" },
      timeframeSource: "url",
    });
    expect(scopedActive).toContain("vs. All time");
    expect(scopedActive).toContain("All time vs. Last 5 yrs");
    expect(scopedActive).toContain('aria-current="true"');
  });
});

describe("SubjectPage GPA by term citations (#592)", () => {
  it("links each term's GPA in the table to its citation row with its calculation", async () => {
    const html = await render({ view });
    expect(html).toMatch(
      /<th scope="row"[^>]*>Spring 2025<\/th><td[^>]*>3\.75<a class="term-cite" href="#gpa-term-1254"/,
    );
    expect(html).toMatch(
      /<li id="gpa-term-1254"[^>]*>[\s\S]*?aria-label="GPA: \(3 × 4\.0 \+ 0 × 3\.5 \+ 1 × 3\.0 \+ 0 × 2\.5 \+ 0 × 2\.0 \+ 0 × 1\.0 \+ 0 × 0\) divided by 4 equals 3\.75">[\s\S]*?<mn class="math-result">3\.75<\/mn>/,
    );
  });
});

describe("SubjectPage students enrolled each term", () => {
  const enrollment: SubjectEnrollment = {
    terms: [
      { termCode: 1252, students: 2864 },
      { termCode: 1254, students: 2806 },
    ],
    sources: [],
  };

  it("adds nothing without enrollment data", async () => {
    const html = await render({ view });
    expect(html).not.toContain("data-enrollment-history");
    expect(html).not.toContain("Students enrolled");
  });

  it("shows the subject's chart below the course list and GPA by term", async () => {
    const html = await render({ view, enrollment, latestTermCode: 1254 });
    const chart = html.indexOf("data-enrollment-history");
    expect(chart).toBeGreaterThan(html.indexOf('id="courses"'));
    expect(chart).toBeGreaterThan(html.indexOf('id="gpa-by-term"'));
    expect(html).not.toContain('<details class="enrollment-history');
    expect(html).toMatch(/<h2[^>]*>Students enrolled each term<\/h2>/);
    expect(html.match(/Students enrolled each term<\/h2>/g)).toHaveLength(1);
    expect(html).toContain(
      "Students in this subject&#39;s courses each fall and spring",
    );
    expect(html).not.toContain("Instructional Reports start");
    expect(html.match(/<rect class="eh-bar/g)).toHaveLength(2);
    expect(html).toContain(
      'data-csv-filename="computer-sciences-students-enrolled"',
    );
  });

  it("leaves the chart out when no term has a count", async () => {
    const html = await render({
      view,
      enrollment: {
        terms: [{ termCode: 1252, students: undefined }],
        sources: [],
      },
    });
    expect(html).not.toContain("data-enrollment-history");
  });
});
