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

  it("fades a spark under 30 grades, singles out no grade and says how few", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeSpark, {
      props: {
        grades: gradesFromCounts({
          A: 9,
          AB: 5,
          B: 4,
          BC: 2,
          C: 1,
          D: 0,
          F: 0,
        }),
      },
    });
    expect(html).toMatch(/class="grade-spark few/);
    expect(html).not.toMatch(/class="top/);
    expect(html).toContain(
      'aria-label="Grade distribution: most common grade A (only 21 grades)"',
    );
  });

  it("draws nothing without grades", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeSpark, {
      props: { grades: noGrades },
    });
    expect(html).not.toContain("<svg");
  });
});
