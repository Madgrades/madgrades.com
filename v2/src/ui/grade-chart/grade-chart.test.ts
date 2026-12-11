import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { gradesFromCounts, noGrades } from "../../domain/grades/grades.ts";
import { nonLetterFromCounts } from "../../domain/grades/non-letter-grades.ts";
import GradeChart from "./grade-chart.astro";

const counts = { A: 30, AB: 20, B: 25, BC: 10, C: 10, D: 3, F: 2 };
const nonLetter = nonLetterFromCounts({
  S: 40,
  U: 5,
  CR: 0,
  N: 0,
  P: 15,
  I: 2,
  NW: 0,
  NR: 0,
  Other: 1,
});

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

  it("links each legend GPA that has a calculation to it with a dagger", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Comparison",
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            grades: gradesFromCounts(counts),
            footnote: { href: "#sources-cumulative", mark: "‡" },
          },
          {
            name: "DENISE RATTERMAN",
            tone: "compare",
            grades: gradesFromCounts(counts),
            footnote: { href: "#sources-selection", mark: "†" },
          },
        ],
      },
    });
    expect(html).toMatch(
      /Cumulative · 3\.\d\d GPA<\/span><sup[^>]*><a class="gpa-footnote[^"]*" href="#sources-cumulative" aria-label="View the GPA calculation for Cumulative">‡<\/a><\/sup>/,
    );
    expect(html).toMatch(
      /DENISE RATTERMAN · 3\.\d\d GPA<\/span><sup[^>]*><a class="gpa-footnote[^"]*" href="#sources-selection" aria-label="View the GPA calculation for DENISE RATTERMAN">†<\/a><\/sup>/,
    );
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

  it("shows non-letter disclosure below A-F chart and adds rows to table without distorting A-F shares", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Cumulative",
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            grades: gradesFromCounts(counts),
            nonLetter,
          },
        ],
      },
    });
    // A-F percentage stays strictly A-F (30/100 = 30.0%)
    expect(html).toContain("30.0%");
    expect(html).toContain("63 non-letter grades");
    expect(html).toContain("S (Satisfactory)");
    expect(html).toContain("P (Progress)");
    expect(html).not.toContain("CR (Credit)");
  });

  it("renders expanded non-letter breakdown and table when A-F grades are empty", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Cumulative",
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            grades: noGrades,
            nonLetter,
          },
        ],
      },
    });
    expect(html).not.toContain("No grades for this selection.");
    expect(html).toContain("non-letter-expanded");
    expect(html).toContain("63 non-letter grades (no A to F grades)");
    expect(html).toContain("<table");
    expect(html).toContain("S (Satisfactory)");
  });
});
