import { experimental_AstroContainer as AstroContainer } from "astro/container";
import {
  gradesFromCounts,
  noGrades,
  type Grades,
} from "../../domain/grades/grades.ts";
import {
  nonLetterFromCounts,
  noNonLetterGrades,
  type NonLetterGrades,
} from "../../domain/grades/non-letter-grades.ts";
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

describe("GradeChart's bars", () => {
  const single = {
    title: "Cumulative",
    series: [
      {
        name: "Cumulative",
        tone: "primary" as const,
        grades: gradesFromCounts(counts),
      },
    ],
  };

  // The mode misleads on a scale whose half steps (AB, BC) split what
  // would be one bin, so every bar looks alike.
  it("draws every bar alike, singling out no grade", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, { props: single });
    expect(html).not.toMatch(/class="[^"]*\btop\b/);
    expect(html).not.toContain("Most common");
  });

  it("does not underline the grade on the axis", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, { props: single });
    expect(html).not.toMatch(/class="grade top/);
    expect(html).not.toMatch(/text-decoration:\s*underline/);
  });

  it("marks no grade when comparing two series", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Comparison",
        series: [
          single.series[0],
          {
            name: "DENISE RATTERMAN",
            tone: "compare",
            grades: gradesFromCounts({ ...counts, B: 40 }),
          },
        ],
      },
    });
    expect(html).not.toContain("Most common");
    expect(html).not.toMatch(/class="[^"]*\btop\b/);
  });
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
    // Shares are of A to F grades, not students or all grades (#727).
    expect(html).toContain("A to F grades (%)");
    expect(html).toMatch(/<th scope="col"[^>]*>Share of A to F grades<\/th>/);
    // Counts are grades too: a student graded twice counts twice.
    expect(html).toMatch(/<th scope="col"[^>]*>Grades<\/th>/);
    expect(html).not.toContain("students");
  });

  it("tips each bar with its share and its count of grades", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GradeChart, {
      props: {
        title: "Cumulative",
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            grades: gradesFromCounts({ ...counts, A: 1500 }),
          },
        ],
      },
    });
    expect(html).toMatch(/title="A: [0-9.]+% \(1,500 grades\)"/);
    expect(html).not.toMatch(/title="[^"]*students\)"/);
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
    expect(html).toContain("Cumulative: share of A to F grades");
    expect(html).toContain("Fall 2024: share of A to F grades");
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
    expect(html).toContain("63 grades outside A to F");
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
    expect(html).toContain("63 grades, all outside A to F");
    expect(html).toContain("<table");
    expect(html).toContain("S (Satisfactory)");
  });

  describe("comparing grades outside A to F", () => {
    const cumulative = nonLetterFromCounts({
      S: 0,
      U: 0,
      CR: 4995,
      N: 174,
      P: 0,
      I: 0,
      NW: 3,
      NR: 0,
      Other: 3,
    });
    const instructor = nonLetterFromCounts({
      S: 0,
      U: 0,
      CR: 300,
      N: 13,
      P: 0,
      I: 0,
      NW: 0,
      NR: 0,
      Other: 0,
    });

    async function render(
      first: { grades: Grades; nonLetter: NonLetterGrades },
      second: { grades: Grades; nonLetter: NonLetterGrades },
    ) {
      const container = await AstroContainer.create();
      return container.renderToString(GradeChart, {
        props: {
          title: "Cumulative vs. LUDMILA RAO",
          series: [
            { name: "Cumulative", tone: "primary", ...first },
            { name: "LUDMILA RAO", tone: "compare", ...second },
          ],
        },
      });
    }

    it("draws both series side by side for each grade, with a legend", async () => {
      const html = await render(
        { grades: noGrades, nonLetter: cumulative },
        { grades: noGrades, nonLetter: instructor },
      );
      expect(html).toContain("grade-chart paired non-letter");
      expect(html).not.toContain("non-letter-expanded");
      // One column per grade either series has, each with two bars.
      const columns = html.match(/<div class="col[ "]/g) ?? [];
      expect(columns).toHaveLength(4);
      expect(html.match(/class="bar primary/g)).toHaveLength(4);
      expect(html.match(/class="bar compare/g)).toHaveLength(4);
      // The legend names who is who, the selection striped like its bars.
      expect(html).toMatch(/<ul class="legend\b/);
      expect(html).toContain("Cumulative: 5,175 grades outside A to F");
      expect(html).toContain("LUDMILA RAO: 313 grades outside A to F");
      expect(html).toContain("swatch primary");
      expect(html).toContain("swatch compare");
      expect(html).toContain("Grades outside A to F (%)");
      // Shares of each series' own grades outside A to F.
      expect(html).toContain('title="CR (Credit): 96.5% (4,995 grades)"');
      expect(html).toContain('title="CR (Credit): 95.8% (300 grades)"');
    });

    it("carries both series in the screen-reader table", async () => {
      const html = await render(
        { grades: noGrades, nonLetter: cumulative },
        { grades: noGrades, nonLetter: instructor },
      );
      const table = /<table[\s\S]*<\/table>/.exec(html)?.[0] ?? "";
      expect(table).toContain("Cumulative: share");
      expect(table).toContain("LUDMILA RAO: grades");
      expect(table).toMatch(
        /CR \(Credit\)<\/th>\s*<td[^>]*>96\.5%<\/td>\s*<td[^>]*>4,995<\/td>\s*<td[^>]*>95\.8%<\/td>\s*<td[^>]*>300<\/td>/,
      );
      expect(table).toMatch(
        /NW \(No Work\)<\/th>\s*<td[^>]*>0\.1%<\/td>\s*<td[^>]*>3<\/td>\s*<td[^>]*>0\.0%<\/td>\s*<td[^>]*>0<\/td>/,
      );
    });

    it("compares only grades outside A to F when only the baseline has A to F grades", async () => {
      const html = await render(
        { grades: gradesFromCounts(counts), nonLetter: cumulative },
        { grades: noGrades, nonLetter: instructor },
      );
      expect(html).toContain("grade-chart paired non-letter");
      // No A to F bars for the baseline alone.
      expect(html).not.toMatch(/<span class="grade[^"]*">\s*AB\s*<\/span>/);
      expect(html).toContain("LUDMILA RAO has no A to F grades to compare.");
    });

    it("shows the selection alone, and says why, when nothing is alike", async () => {
      const html = await render(
        { grades: gradesFromCounts(counts), nonLetter: noNonLetterGrades },
        { grades: noGrades, nonLetter: instructor },
      );
      expect(html).not.toMatch(/<ul class="legend\b/);
      expect(html).toContain("non-letter-expanded");
      expect(html).toContain("313 grades for LUDMILA RAO, all outside A to F");
      expect(html).toContain("Cumulative has no grades outside A to F to compare.");
    });
  });

  it("names the terms each kind of grade comes from when the course switched", async () => {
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
            modeSpans: {
              letter: "Spring 1997 to Spring 2008",
              nonLetter: "Fall 2008 to Spring 2016",
            },
          },
        ],
      },
    });
    expect(html).toContain(
      "A to F grades are from Spring 1997 to Spring 2008. Grades outside A to F are from Fall 2008 to Spring 2016.",
    );
  });
});
