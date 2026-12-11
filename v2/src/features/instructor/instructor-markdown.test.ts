import { describe, expect, it } from "vitest";
import type { Subject } from "../../domain/course/course.ts";
import type { InstructorView } from "../../domain/instructor/instructor-view.ts";
import { withLocale } from "../../i18n/i18n.ts";
import { instructorMarkdown } from "./instructor-markdown.ts";

const counts = { A: 3, AB: 0, B: 1, BC: 0, C: 0, D: 0, F: 0 };
const fall = {
  code: 1252,
  season: "fall",
  year: 2024,
  label: "Fall 2024",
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
  id: "c1",
  code: "aaaa",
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
  range: { first: fall, last: fall },
  gpaSeries: [{ kind: "graded", term: fall, counts }],
  courses: [
    {
      course,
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

describe("instructorMarkdown", () => {
  const markdown = withLocale("en", () => instructorMarkdown(view, subjects));

  it("names the instructor and links the canonical page", () => {
    expect(markdown).toMatch(/^# MARC RENAULT\n/);
    expect(markdown).toContain(
      "- Page: https://madgrades.com/instructors/vzghw\n",
    );
  });

  it("gives the GPA, the grade table and recent terms", () => {
    expect(markdown).toContain("- Average GPA: 3.750\n");
    expect(markdown).toContain("## Cumulative grades");
    expect(markdown).toContain("| Fall 2024 | 3.750 | 4 |");
  });

  it("lists their courses with links, leaving out GPAs they never gave", () => {
    expect(markdown).toContain(
      "| [COMP SCI 577](https://madgrades.com/courses/aaaa/introduction-to-algorithms) | Introduction to Algorithms | 3.750 | 2024-2025 |",
    );
    expect(markdown).toContain(
      "| [COMP SCI 699](https://madgrades.com/courses/bbbb/directed-study) | Directed Study |  | 2025-2025 |",
    );
  });

  it("ends with its sources: the formula and the page's Sources", () => {
    const sources = markdown.slice(markdown.indexOf("## Sources"));
    expect(sources).toMatch(
      /^## Sources\n\n- Calculation: \(.+\) \/ [\d,]+ = \d\.\d{3}\n/,
    );
    expect(sources).toContain("#sources\n");
  });

  it("names the range by the terms with grades, not a scheduled one", () => {
    const scheduled = {
      code: 1272,
      season: "fall",
      year: 2026,
      label: "Fall 2026",
    } as const;
    const withSchedule: InstructorView = {
      ...view,
      range: { first: fall, last: scheduled },
      gpaSeries: [...view.gpaSeries, { kind: "no-grades", term: scheduled }],
    };
    const text = withLocale("en", () =>
      instructorMarkdown(withSchedule, subjects),
    );
    expect(text).toContain("- Terms: Fall 2024 to Fall 2024\n");
  });
});
