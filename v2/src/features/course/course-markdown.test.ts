import { describe, expect, it } from "vitest";
import type { Course, Subject } from "../../domain/course/course.ts";
import type { CourseView, GpaPoint } from "../../domain/course/course-view.ts";
import { withLocale } from "../../i18n/i18n.ts";
import { courseMarkdown, instructorLimit } from "./course-markdown.ts";

const counts = { A: 3, AB: 0, B: 1, BC: 0, C: 0, D: 0, F: 0 };
function term(code: number, label: string) {
  return { code, season: "fall", year: 2000 + code, label } as const;
}
const subjects = new Map<string, Subject>(
  [
    ["266", "Computer Sciences", "COMP SCI"],
    ["600", "Mathematics", "MATH"],
  ].map(([code = "", name = "", abbreviation = ""]) => [
    code,
    { code, name, abbreviation, graded: 0, averageGraded: 0, gpa: undefined },
  ]),
);
const course: Course = {
  id: "c1",
  code: "aaaa",
  number: "577",
  subjectCodes: ["266", "600"],
  title: "Introduction to Algorithms",
  graded: 4,
  averageGraded: 4,
  gpa: 3.75,
};
const series: GpaPoint[] = [
  ...Array.from({ length: 10 }, (_, i): GpaPoint => ({
    kind: "graded",
    term: term(i, `Term ${String(i)}`),
    counts,
  })),
  { kind: "no-grades", term: term(10, "Summer 2010") },
];
const view: CourseView = {
  latestSubjectCodes: [],
  hasPrerequisitesPage: false,
  instructorOptions: Array.from({ length: instructorLimit + 3 }, (_, i) => ({
    id: String(i),
    name: i === 0 ? "MARC | RENAULT" : `PERSON ${String(i)}`,
    gpa: 3.5,
    years: { first: 2010, last: 2024 },
  })),
  termOptions: [],
  selection: { instructorId: undefined, termCode: undefined },
  cumulative: { kind: "graded", counts },
  grades: { kind: "graded", counts },
  range: { first: term(0, "Fall 1996"), last: term(9, "Spring 2026") },
  gpaSeries: series,
  cumulativeGpaSeries: series,
};

describe("courseMarkdown", () => {
  const markdown = withLocale("en", () =>
    courseMarkdown(course, subjects, view),
  );

  it("names the course, its listings and its canonical page", () => {
    expect(markdown).toMatch(
      /^# COMP SCI 577, MATH 577: Introduction to Algorithms\n/,
    );
    expect(markdown).toContain("- Page: https://madgrades.com/courses/aaaa\n");
    expect(markdown).toContain(
      "- Listed as: COMP SCI 577 ([Computer Sciences](https://madgrades.com/subjects/266/computer-sciences)); MATH 577 ([Mathematics](https://madgrades.com/subjects/600/mathematics))",
    );
    expect(markdown).toContain("not affiliated with or endorsed by UW-Madison");
  });

  it("gives the GPA and the cumulative grade table", () => {
    expect(markdown).toContain("- Average GPA: 3.750\n");
    expect(markdown).toContain("- Students graded A to F: 4\n");
    expect(markdown).toContain("- Terms: Fall 1996 to Spring 2026\n");
    expect(markdown).toContain(
      "| Grade | Students | Share |\n| --- | ---: | ---: |\n| A | 3 | 75.0% |",
    );
  });

  it("lists the eight newest graded terms, newest first", () => {
    const section = markdown.split("## Recent terms\n")[1]?.split("##")[0];
    const terms = [...(section ?? "").matchAll(/^\| (Term \d+) \|/gm)].map(
      (m) => m[1],
    );
    expect(terms).toEqual(
      [9, 8, 7, 6, 5, 4, 3, 2].map((i) => `Term ${String(i)}`),
    );
    expect(markdown).not.toContain("Summer 2010");
  });

  it("links the first instructors and says how many more there are", () => {
    expect(markdown).toContain(
      "| [MARC \\| RENAULT](https://madgrades.com/instructors/0) | 3.500 | 2010-2024 |",
    );
    expect(markdown).toContain("3 more on the page.");
  });

  it("is plain markdown: no HTML, no scripts", () => {
    expect(markdown).not.toMatch(/<[a-z]/i);
  });

  it("says so when the course never gave A to F grades", () => {
    const none = withLocale("en", () =>
      courseMarkdown(course, subjects, {
        ...view,
        cumulative: { kind: "none" },
        cumulativeGpaSeries: [],
        instructorOptions: [],
        range: undefined,
      }),
    );
    expect(none).toContain("- No A to F grades were reported.");
    expect(none).not.toContain("## Cumulative grades");
    expect(none).not.toContain("GPA: ");
  });

  it("ends with its sources: the formula and the page's Sources", () => {
    const sources = markdown.slice(markdown.indexOf("## Sources"));
    expect(sources).toMatch(
      /^## Sources\n\n- Calculation: \(.+\) \/ [\d,]+ = \d\.\d{3}\n/,
    );
    expect(sources).toContain("#sources\n");
  });
});
