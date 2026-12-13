import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { gradesFromCounts } from "../../../domain/grades/grades.ts";
import PopularSubjects from "./popular-subjects.astro";

const grades = gradesFromCounts({
  A: 42,
  AB: 18,
  B: 17,
  BC: 8,
  C: 8,
  D: 4,
  F: 3,
});

describe("PopularSubjects", () => {
  it("renders subject cards with sparklines and without GPA numbers", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(PopularSubjects, {
      props: {
        totalSubjects: 212,
        subjects: [
          {
            code: "266",
            abbreviation: "COMP SCI",
            name: "Computer Sciences",
            href: "/subjects/266",
            graded: 150200,
            grades,
          },
          {
            code: "820",
            abbreviation: "PSYCH",
            name: "Psychology",
            href: "/subjects/820",
            graded: 210400,
            grades,
          },
        ],
      },
    });
    expect(html).toContain("Browse by subject");
    expect(html).toContain("All 212 subjects");
    expect(html).toContain('href="/subjects/266"');
    expect(html).toContain('href="/explore/subjects"');
    expect(html).toContain("COMP SCI");
    expect(html).toContain("150K grades");
    expect(html.match(/class="grade-spark[ "]/g)).toHaveLength(2);
    expect(html).not.toMatch(/\b[0-4]\.\d\d\b/);
  });

  it("renders nothing when subjects are empty", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(PopularSubjects, {
      props: { subjects: [], totalSubjects: 0 },
    });
    expect(html.trim()).toBe("");
  });
});
