import { experimental_AstroContainer as AstroContainer } from "astro/container";
import type { Course, Subject } from "../../../domain/course/course.ts";
import type { SubjectView } from "../../../domain/subject/subject-view.ts";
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
const course: Course = {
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
  courses: { items: [course], total: 31 },
};
const query: SubjectQuery = { page: 1, sort: "gpa_total", order: "desc" };

async function render(props: { view: SubjectView; query?: SubjectQuery }) {
  const container = await AstroContainer.create();
  return container.renderToString(SubjectPage, {
    props: { query, ...props, subjects },
  });
}

describe("SubjectPage", () => {
  it("shows the subject's terms, charts and courses", async () => {
    const html = await render({ view });
    expect(html).toContain("<h1");
    expect(html).toContain("Computer Sciences");
    expect(html).toContain("COMP SCI");
    expect(html).toContain("Fall 2024 to Spring 2025");
    expect(html).toContain("Computer Sciences: Cumulative");
    expect(html).toContain("Average GPA over time");
    expect(html).toContain("Courses (31)");
    expect(html).toContain('href="/courses/aaaa/introduction-to-algorithms"');
    expect(html).toContain("COMP SCI 577");
    expect(html).toContain("1,234");
  });

  it("sorts and pages within the subject's URL", async () => {
    const html = await render({
      view,
      query: { page: 2, sort: "gpa", order: "asc" },
    });
    // Clicking the sorted column flips it; another sorts ascending from page 1.
    expect(html).toContain('href="/subjects/266?sort=gpa"');
    expect(html).toContain('href="/subjects/266?sort=count_avg&amp;order=asc"');
    // 31 courses are 3 pages of 15.
    expect(html).toContain(
      'href="/subjects/266?page=3&amp;sort=gpa&amp;order=asc"',
    );
  });

  it("says when there are no grades", async () => {
    const html = await render({
      view: {
        ...view,
        grades: { kind: "none" },
        range: undefined,
        gpaSeries: [],
        courses: { items: [], total: 0 },
      },
    });
    expect(html).toContain("No grades have been reported for this subject.");
    expect(html).not.toContain("Average GPA over time");
    expect(html).not.toContain("Courses (");
  });
});
