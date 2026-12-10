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
    expect(one).not.toContain("-compare-stripe");
    expect(two).toMatch(/class="legend[^"]*"/);
    expect(two.indexOf('class="legend')).toBeLessThan(
      two.indexOf('class="x-ticks'),
    );
    expect(two).toMatch(/<pattern[^>]+id="gpa-[^"]+-compare-stripe"/);
    expect(two).toMatch(/--compare-pattern:url\(#gpa-[^)]+-compare-stripe\)/);
  });

  it("assigns unique SVG pattern IDs when multiple paired charts render", async () => {
    const container = await AstroContainer.create();
    const props = {
      terms: ["Fall 2020", "Spring 2021"],
      series: [
        { name: "First course", tone: "primary" as const, values: [3, 3.1] },
        { name: "Second course", tone: "compare" as const, values: [2.5, 2.6] },
      ],
    };
    const first = await container.renderToString(GpaChart, { props });
    const second = await container.renderToString(GpaChart, { props });
    const firstId = /id="(gpa-[^"]+-compare-stripe)"/.exec(first)?.[1];
    const secondId = /id="(gpa-[^"]+-compare-stripe)"/.exec(second)?.[1];
    expect(firstId).toBeDefined();
    expect(secondId).toBeDefined();
    expect(firstId).not.toBe(secondId);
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
        report: {
          entityName: "COMP SCI 577: Introduction to Algorithms",
          entityCode: "gxsj",
          pagePath: "/courses/gxsj/introduction-to-algorithms",
        },
      },
    });
    expect(html).toMatch(/<th scope="col"[^>]*>Source<\/th>/);
    expect(html).toContain("Grade Report p. 110");
    expect(html).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421",
    );
    expect(html).toContain(">CSV</a>)");
    expect(html).toContain('aria-label="Report a data issue for Spring 2026"');
    expect(html).toContain('title="Report a data issue"');
    expect(html).not.toContain(">Report</a>");
    expect(html).toContain("mailto:hello@madgrades.com?subject=");
  });

  it("keeps the Source column in two-series instructor comparison tables", async () => {
    const container = await AstroContainer.create();
    const sources = new Map([
      [
        1264,
        {
          termCode: 1264,
          pdfPageStart: 313,
          pdfPageEnd: 313,
          cleanCsvLineStart: 421,
          cleanCsvLineEnd: 421,
          rawCsvLineStart: 812,
          rawCsvLineEnd: 812,
          pdfUrl:
            "https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/1264-grades.pdf#page=313",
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
        series: [
          { name: "Course cumulative", tone: "primary", values: [3.1, 3.3] },
          { name: "MARC RENAULT", tone: "compare", values: [undefined, 3.45] },
        ],
        sources,
        report: {
          entityName: "COMP SCI 577: Introduction to Algorithms",
          entityCode: "gxsj",
          pagePath:
            "/courses/gxsj/introduction-to-algorithms?instructorId=0006043085",
        },
      },
    });
    expect(html).toMatch(/<th scope="col"[^>]*>Course cumulative<\/th>/);
    expect(html).toMatch(/<th scope="col"[^>]*>MARC RENAULT<\/th>/);
    expect(html).toMatch(/<th scope="col"[^>]*>Source<\/th>/);
    expect(html).toContain("Grade Report p. 313");
    expect(html).toContain(
      'href="/sources/pdf/1264.pdf#page=313" target="_blank" rel="noopener noreferrer"',
    );
    expect(html).toContain(">CSV</a>)");
    expect(html).toContain('title="Report a data issue"');
    expect(html).toContain('aria-label="Report a data issue for Spring 2026"');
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

  it("renders zoomed dots-layer ticks without connecting hairlines", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2023", "Spring 2024", "Fall 2024", "Spring 2025"],
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            values: [2.85, 3.05, undefined, 3.25],
          },
        ],
      },
    });
    expect(html).toContain("dots-ticks");
    expect(html).toContain(">2.5<");
    expect(html).toContain(">3.0<");
    expect(html).toContain(">3.5<");
    expect(html).not.toMatch(/class="hairline[ "]/);
    expect(html).toContain("--y-dots:");
  });

  it("renders clickable term links and highlights the selected semester", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2024", "Spring 2025"],
        termCodes: [1252, 1254],
        termHrefs: [
          "/courses/gxsj/introduction-to-algorithms?termCode=1252",
          "/courses/gxsj/introduction-to-algorithms",
        ],
        selectedTermCode: 1254,
        series: [{ name: "Cumulative", tone: "primary", values: [3.1, 3.3] }],
      },
    });
    expect(html).toContain("has-selection");
    expect(html).toContain(
      'href="/courses/gxsj/introduction-to-algorithms?termCode=1252"',
    );
    expect(html).toContain('aria-label="Filter by Fall 2024"');
    expect(html).toContain(
      'aria-label="Showing Spring 2025, clear term filter"',
    );
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("bar-gpa active");
    expect(html).toContain("Tap again to filter");
    expect(html).toContain("Tap again to clear");
  });
});
