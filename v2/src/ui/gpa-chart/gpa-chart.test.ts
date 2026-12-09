import { experimental_AstroContainer as AstroContainer } from "astro/container";
import GpaChart from "./gpa-chart.astro";

describe("GpaChart", () => {
  it("omits a bar at a term without grades and never shows it as 0", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021", "Fall 2021"],
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            values: [3.1, undefined, 3.2],
          },
        ],
      },
    });
    expect(html).toContain("No grades");
    expect(html).not.toMatch(/>0\.00?</);
    // Two bars, one per graded term across the gap.
    expect(html.match(/class="bar-gpa[ "]/g)).toHaveLength(2);
  });

  it("shows a legend above the x-axis labels only when comparing", async () => {
    const container = await AstroContainer.create();
    const one = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [{ name: "A", tone: "primary", values: [3, 3.1] }],
      },
    });
    const two = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [
          { name: "First course", tone: "primary", values: [3, 3.1] },
          { name: "Second course", tone: "compare", values: [2.5, 2.6] },
        ],
      },
    });
    expect(one).not.toContain('class="legend"');
    expect(two).toMatch(/class="legend[^"]*"/);
    expect(two.indexOf('class="legend')).toBeLessThan(
      two.indexOf('class="x-ticks'),
    );
  });
});

describe("GpaChart tooltips", () => {
  it("gives each term a focusable column with every series GPA", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [
          { name: "Cumulative", tone: "primary", values: [3.04, 3.1] },
          { name: "OLSON", tone: "compare", values: [undefined, 3.5] },
        ],
      },
    });
    expect(html.match(/class="column (start|end)/g)).toHaveLength(2);
    // One tab stop; arrow keys move between terms.
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain("Cumulative: 3.04");
    expect(html).toContain("OLSON: no grades");
    expect(html).toContain("OLSON: 3.50");
  });

  it("draws a single term as one bar with its tooltip", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020"],
        series: [{ name: "Cumulative", tone: "primary", values: [3.2] }],
      },
    });
    expect(html.match(/class="bar-gpa[ "]/g)).toHaveLength(1);
    expect(html).toContain("Average GPA: 3.20");
  });

  it("adds a Source column in the table when per-term provenance is provided", async () => {
    const container = await AstroContainer.create();
    const sources = new Map([
      [
        1264,
        {
          termCode: 1264,
          pdfPageStart: 110,
          pdfPageEnd: 110,
          cleanCsvLineStart: 421,
          cleanCsvLineEnd: 421,
          rawCsvLineStart: 812,
          rawCsvLineEnd: 812,
          pdfUrl:
            "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=110",
          cleanCsvUrl:
            "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv#L421",
          rawCsvUrl:
            "https://github.com/Madgrades/madgrades-course-data/blob/main/raw/1264-PDGR.csv#L812",
        },
      ],
    ]);
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2025", "Spring 2026"],
        termCodes: [1262, 1264],
        series: [{ name: "Cumulative", tone: "primary", values: [3.1, 3.3] }],
        sources,
      },
    });
    expect(html).toMatch(/<th scope="col"[^>]*>Source<\/th>/);
    expect(html).toContain("PDF p. 110");
    expect(html).toContain(">CSV</a>");
  });

  it("omits the Source column when no term has provenance", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2025"],
        termCodes: [1262],
        series: [{ name: "Cumulative", tone: "primary", values: [3.1] }],
        sources: new Map(),
      },
    });
    expect(html).not.toMatch(/<th scope="col"[^>]*>Source<\/th>/);
  });
});
