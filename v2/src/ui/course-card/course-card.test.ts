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
    expect(html).toMatch(/class="grade-spark\b/);
  });

  it("shows a quiet No grades indicator when grades are absent", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCard, {
      props: {
        title: "Independent Study",
        codes: ["COMP SCI 699"],
        href: "/courses/3",
        grades: { kind: "none" },
      },
    });
    expect(html).not.toMatch(/class="grade-spark\b/);
    expect(html).toMatch(/<span class="no-grades[^"]*"[^>]*>No grades<\/span>/);
  });

  it("caps cross-listed subject codes to 3 and shows a muted +N count", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCard, {
      props: {
        title: "Cooperative Education Program",
        codes: [
          "B M E 1",
          "C B E 1",
          "CIV ENGR 1",
          "E C E 1",
          "E M A 1",
          "G L E 1",
          "I SY E 1",
          "M E 1",
          "M S & E 1",
        ],
        href: "/courses/4",
      },
    });
    expect(html).toContain("B M E 1");
    expect(html).toContain("C B E 1");
    expect(html).toContain("CIV ENGR 1");
    expect(html).not.toContain("E C E 1");
    expect(html).toMatch(/<span class="more-codes[^"]*"[^>]*>\+6<\/span>/);
  });

  it("renders all codes without +N when there are 3 or fewer", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseCard, {
      props: {
        title: "Linear Algebra",
        codes: ["MATH 340", "COMP SCI 340", "STAT 340"],
        href: "/courses/5",
      },
    });
    expect(html).toContain("MATH 340");
    expect(html).toContain("COMP SCI 340");
    expect(html).toContain("STAT 340");
    expect(html).not.toContain("more-codes");
  });
});
