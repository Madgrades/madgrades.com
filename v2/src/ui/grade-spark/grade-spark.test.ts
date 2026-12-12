import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import GradeSpark from "./grade-spark.astro";

describe("GradeSpark", () => {
  it("draws 7 alike bars labelled with each grade's share", async () => {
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
    // The most common grade reads as the typical grade and conflicts with
    // the average, so no bar is singled out and the label gives every share.
    expect(html).toContain(
      'aria-label="Grade distribution: A 30%, AB 15%, B 25%, BC 13%, C 10%, D 4%, F 2%"',
    );
    expect(html).not.toMatch(/class="top/);
    expect(html).not.toContain("most common");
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
      'aria-label="Grade distribution: A 43%, AB 24%, B 19%, BC 10%, C 5%, D 0%, F 0% (only 21 grades)"',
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
