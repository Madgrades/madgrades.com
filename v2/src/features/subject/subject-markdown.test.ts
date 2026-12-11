import { describe, expect, it } from "vitest";
import type { Subject } from "../../domain/course/course.ts";
import type { SubjectView } from "../../domain/subject/subject-view.ts";
import { withLocale } from "../../i18n/i18n.ts";
import { subjectMarkdown } from "./subject-markdown.ts";

const counts = { A: 3, AB: 0, B: 1, BC: 0, C: 0, D: 0, F: 0 };
const fall = {
  code: 1252,
  season: "fall",
  year: 2024,
  label: "Fall 2024",
} as const;
const subject: Subject = {
  code: "266",
  name: "Computer Sciences",
  abbreviation: "COMP SCI",
  graded: 1234,
  averageGraded: 40,
  gpa: 3.4,
};
const view: SubjectView = {
  subject,
  grades: { kind: "graded", counts },
  range: { first: fall, last: fall },
  gpaSeries: [{ kind: "graded", term: fall, counts }],
  courses: {
    items: [
      {
        id: "c1",
        code: "aaaa",
        number: "577",
        subjectCodes: ["266"],
        title: "Introduction to Algorithms",
        graded: 1234,
        averageGraded: 40,
        gpa: 3.4,
      },
    ],
    total: 250,
  },
  courseRows: [],
};

describe("subjectMarkdown", () => {
  const markdown = withLocale("en", () =>
    subjectMarkdown(view, new Map([["266", subject]])),
  );

  it("names the subject and its code and links the canonical page", () => {
    expect(markdown).toMatch(/^# Computer Sciences \(COMP SCI\)\n/);
    expect(markdown).toContain("- Subject code: 266\n");
    expect(markdown).toContain(
      "- Page: https://madgrades.com/subjects/266/computer-sciences\n",
    );
  });

  it("gives the GPA, the grade table, recent terms and its courses", () => {
    expect(markdown).toContain("- Average GPA: 3.750\n");
    expect(markdown).toContain("## Cumulative grades");
    expect(markdown).toContain("## Recent terms");
    expect(markdown).toContain(
      "| [COMP SCI 577](https://madgrades.com/courses/aaaa/introduction-to-algorithms) | Introduction to Algorithms | 3.400 | 1,234 |",
    );
    expect(markdown).toContain("250 courses in all");
  });

  it("ends with its sources: the formula and the page's Sources", () => {
    const sources = markdown.slice(markdown.indexOf("## Sources"));
    expect(sources).toMatch(
      /^## Sources\n\n- Calculation: \(.+\) \/ [\d,]+ = \d\.\d{3}\n/,
    );
    expect(sources).toContain("#sources\n");
  });
});
