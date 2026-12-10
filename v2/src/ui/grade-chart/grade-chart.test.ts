import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import GradeChart from "./grade-chart.astro";

const counts = { A: 30, AB: 20, B: 25, BC: 10, C: 10, D: 3, F: 2 };

describe("GradeChart", () => {
  it("labels each bar with its share and count, and carries a table", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Cumulative",
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            grades: gradesFromCounts(counts),
          },
        ],
      },
    });
    expect(html).toContain("30.0%");
    expect(html).toContain("<table");
    expect(html).not.toMatch(/<ul class="legend\b/);
  });

  it("shows a legend when comparing two series", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Comparison",
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            grades: gradesFromCounts(counts),
          },
          {
            name: "Fall 2024",
            tone: "compare",
            grades: gradesFromCounts(counts),
          },
        ],
      },
    });
    expect(html).toMatch(/<ul class="legend\b/);
    expect(html).toContain("Cumulative · 3.");
    expect(html).toContain("Fall 2024 · 3.");
    expect(html).toContain("grade-chart paired");
    expect(html).toContain("bar compare");
    expect(html).toContain("swatch compare");
  });

  it("says there are no grades instead of drawing zeros", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Fall 2026",
        series: [{ name: "Fall 2026", tone: "primary", grades: noGrades }],
      },
    });
    expect(html).toContain("No grades for this selection.");
    expect(html).not.toContain("0.0%");
    expect(html).not.toContain("0.00 GPA");
  });
});
