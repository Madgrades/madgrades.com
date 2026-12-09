import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import GradeSpark from "./grade-spark.astro";

describe("GradeSpark", () => {
  it("draws 7 bars labelled with the most common grade", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeSpark, {
      props: {
        grades: gradesFromCounts({
          A: 30,
          AB: 15,
          B: 25,
          BC: 13,
          C: 10,
          D: 4,
          F: 2,
        }),
      },
    });
    expect(html.match(/<rect/g)).toHaveLength(7);
    expect(html).toContain(
      'aria-label="Grade distribution: most common grade A"',
    );
    expect(html).not.toMatch(/\d\.\d{2,}\s*GPA/);
  });

  it("draws nothing without grades", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeSpark, {
      props: { grades: noGrades },
    });
    expect(html).not.toContain("<svg");
  });
});
