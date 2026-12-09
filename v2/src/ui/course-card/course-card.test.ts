import { experimental_AstroContainer as AstroContainer } from "astro/container";
import CourseCard from "./course-card.astro";

describe("CourseCard", () => {
  it("links the title to the course and shows the codes", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCard, {
      props: {
        title: "Introduction to Algorithms",
        codes: ["COMP SCI 577"],
        href: "/courses/1",
      },
    });
    expect(html).toMatch(
      /<a class="title[^"]*" href="\/courses\/1"[^>]*>Introduction to Algorithms<\/a>/,
    );
    expect(html).toContain("COMP SCI 577");
    expect(html).not.toContain("Compare with this course");
  });

  it("offers the comparison while picking a second course", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCard, {
      props: {
        title: "Linear Algebra",
        codes: ["MATH 340"],
        href: "/courses/2",
        compareHref: "/courses/1?compareWith=2",
      },
    });
    expect(html).toContain('href="/courses/1?compareWith=2"');
    expect(html).toContain("Compare with this course");
  });

  it("shows a line of detail", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCard, {
      props: {
        title: "Linear Algebra",
        codes: ["MATH 340"],
        href: "/courses/2",
        detail: "GPA 3.12",
      },
    });
    expect(html).toMatch(/<span class="detail[^"]*"[^>]*>GPA 3.12<\/span>/);
  });

  it("renders a grade sparkline when grades are provided", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCard, {
      props: {
        title: "Linear Algebra",
        codes: ["MATH 340"],
        href: "/courses/2",
        grades: {
          kind: "graded",
          counts: { A: 3, AB: 1, B: 0, BC: 0, C: 0, D: 0, F: 0 },
        },
      },
    });
    expect(html).toContain('class="grade-spark"');
  });
});
