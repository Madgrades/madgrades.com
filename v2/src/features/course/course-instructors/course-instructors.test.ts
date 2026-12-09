import { experimental_AstroContainer as AstroContainer } from "astro/container";
import CourseInstructors from "./course-instructors.astro";

describe("CourseInstructors", () => {
  it("lists instructors with filter and profile links and never prints GPA numbers", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CourseInstructors, {
      props: {
        courseUrl: "/courses/gxsj/introduction-to-algorithms",
        selectedId: "001",
        instructors: [
          {
            id: "001",
            name: "Marc Renault",
            gpa: 3.15,
            years: { first: 2018, last: 2026 },
          },
          {
            id: "002",
            name: "Jin-Yi Cai",
            gpa: 3.02,
            years: { first: 2015, last: 2024 },
          },
        ],
      },
    });
    expect(html).toContain("Marc Renault");
    expect(html).toContain("Showing");
    expect(html).toContain("Jin-Yi Cai");
    expect(html).toContain("Filter chart");
    expect(html).toContain('href="/instructors/002"');
    expect(html).not.toMatch(/\b[0-4]\.\d\d\b/);
  });
});
