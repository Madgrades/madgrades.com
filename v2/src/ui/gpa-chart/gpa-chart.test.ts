import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { termFromCode, type Term } from "../../domain/terms/term.ts";
import GpaChart from "./gpa-chart.astro";
import { isLabelledTerm } from "./gpa-chart-rows.ts";

const termOf = (code: number): Term => {
  const found = termFromCode(code);
  if (found === undefined) {
    throw new Error(`bad code ${String(code)}`);
  }
  return found;
};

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
            graded: [100, undefined, 100],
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
        series: [
          { name: "A", tone: "primary", values: [3, 3.1], graded: [100, 100] },
        ],
      },
    });
    const two = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [
          {
            name: "First course",
            tone: "primary",
            values: [3, 3.1],
            graded: [100, 100],
          },
          {
            name: "Second course",
            tone: "compare",
            values: [2.5, 2.6],
            graded: [100, 100],
          },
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
        {
          name: "First course",
          tone: "primary" as const,
          values: [3, 3.1],
          graded: [100, 100],
        },
        {
          name: "Second course",
          tone: "compare" as const,
          values: [2.5, 2.6],
          graded: [100, 100],
        },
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

describe("GpaChart grade counts", () => {
  it("gives each term's grade count and marks a GPA on fewer than 30", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [
          {
            name: "Whole course",
            tone: "primary",
            values: [3.1, 3.4],
            graded: [412, 12],
          },
        ],
      },
    });
    expect(html).toContain("Average GPA: 3.10 (412 grades)");
    expect(html).toContain("Average GPA: 3.40 (only 12 grades)");
    expect(html.match(/class="mark primary few"/g)).toHaveLength(1);
    expect(html.match(/class="bar-gpa few"/g)).toHaveLength(1);
    // The key names the hollow, faded kind; filled is every other term.
    expect(html).toContain("Under 30 grades");
    expect(html).not.toContain("30+ grades");
    // The table gives each term's count, which the key refers to.
    expect(html).toContain('<th scope="col" class="graded-col">Grades</th>');
    expect(html).toMatch(/<td class="graded-cell" data-sort="412" data-csv-value="412">412<\/td>/);
  });

  it("says whose grades a pair's Grades columns count", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020"],
        series: [
          {
            name: "Whole course",
            tone: "primary",
            values: [3.1],
            graded: [412],
          },
          { name: "Jane Doe", tone: "compare", values: [3.4], graded: [1200] },
        ],
      },
    });
    // Each head reads "Grades" beside its series; screen readers and the
    // CSV get whose.
    expect(html).toContain('aria-label="Jane Doe grades"');
    expect(html).toContain('data-csv-label="Jane Doe grades"');
    // The CSV takes the exact count, not the compact one shown.
    expect(html).toContain('data-csv-value="1200">1.2K</td>');
    // On a phone the count sits under each GPA instead, kept out of the CSV.
    expect(html).toContain(
      '<span class="graded-inline" data-csv-skip>1.2K grades</span>',
    );
  });

  it("keys only the kinds of mark a chart draws", async () => {
    const container = await AstroContainer.create();
    const render = (graded: number[]) =>
      container.renderToString(GpaChart, {
        props: {
          terms: ["Fall 2020", "Spring 2021"],
          series: [
            {
              name: "Whole course",
              tone: "primary",
              values: [3.1, 3.4],
              graded,
            },
          ],
        },
      });
    // All on 30 or more: nothing drawn differently, so no key at all.
    const enough = await render([412, 300]);
    expect(enough).not.toContain("gpa-key");
    // All on fewer: the hollow kind is named.
    const few = await render([12, 8]);
    expect(few).toContain("Under 30 grades");
  });

  it("keys the timeframe band only when some term is outside it", async () => {
    const container = await AstroContainer.create();
    const codes = [1172, 1174, 1182, 1184];
    const props = {
      terms: codes.map((code) => termOf(code).label),
      termCodes: codes,
      series: [
        {
          name: "All semesters",
          tone: "primary" as const,
          values: [2.8, 2.85, 2.9, 3],
          graded: [100, 100, 100, 100],
        },
      ],
    };
    const narrow = await container.renderToString(GpaChart, {
      props: { ...props, windowBounds: { minCode: 1182, maxCode: 1184 } },
    });
    expect(narrow).toContain("Your timeframe");
    const all = await container.renderToString(GpaChart, {
      props: { ...props, windowBounds: { minCode: 1172, maxCode: 1184 } },
    });
    expect(all).not.toContain("Your timeframe");
  });
});

describe("GpaChart tooltips", () => {
  it("gives each term a focusable column with every series GPA", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Fall 2020", "Spring 2021"],
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            values: [3.04, 3.1],
            graded: [100, 100],
          },
          {
            name: "OLSON",
            tone: "compare",
            values: [undefined, 3.5],
            graded: [undefined, 100],
          },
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
        series: [
          { name: "Cumulative", tone: "primary", values: [3.2], graded: [100] },
        ],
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
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            values: [3.1, 3.3],
            graded: [100, 100],
          },
        ],
        sources,
        reportable: true,
      },
    });
    expect(html).toMatch(/<th scope="col"[^>]*>Source<\/th>/);
    // A no-break space keeps "p. 110" on one line when the cell wraps.
    expect(html).toContain("Grade Report p.\u00a0110");
    expect(html).toContain('href="/sources/pdf/1264.pdf#page=110"');
    expect(html).toContain(
      "https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/1264.csv?plain=1#L421",
    );
    expect(html).toContain(">CSV</a>)");
    expect(html).toContain('aria-label="Report a data issue for Spring 2026"');
    expect(html).toContain('title="Report a data issue"');
    expect(html).not.toContain(">Report</a>");
    expect(html).toContain("mailto:hello@madgrades.com?subject=");
    expect(html).toContain('data-term-report="Spring 2026"');
    expect(html).toContain('data-gpa="3.30"');
    expect(html).toContain('data-lines="L421"');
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
          {
            name: "Course cumulative",
            tone: "primary",
            values: [3.1, 3.3],
            graded: [100, 100],
          },
          {
            name: "MARC RENAULT",
            tone: "compare",
            values: [undefined, 3.45],
            graded: [undefined, 100],
          },
        ],
        sources,
        reportable: true,
      },
    });
    expect(html).toMatch(/<th scope="col"[^>]*>Course cumulative<\/th>/);
    expect(html).toMatch(/<th scope="col"[^>]*>MARC RENAULT<\/th>/);
    expect(html).toMatch(/<th scope="col"[^>]*>Source<\/th>/);
    expect(html).toContain("Grade Report p.\u00a0313");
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
        series: [
          { name: "Cumulative", tone: "primary", values: [3.1], graded: [100] },
        ],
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
            graded: [100, 100, undefined, 100],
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
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            values: [3.1, 3.3],
            graded: [100, 100],
          },
        ],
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

  it("links each cited term's GPA in the table to its row in the chart's sources (#592)", async () => {
    const container = await AstroContainer.create();
    const source = (termCode: number) => ({
      termCode,
      pdfPageStart: 110,
      pdfPageEnd: 110,
      cleanCsvLineStart: 421,
      cleanCsvLineEnd: 421,
      rawCsvLineStart: 812,
      rawCsvLineEnd: 812,
      pdfUrl: `https://raw.githubusercontent.com/Madgrades/madgrades-pdf-archive/main/grades/${String(termCode)}-grades.pdf#page=110`,
      cleanCsvUrl: `https://github.com/Madgrades/madgrades-course-data/blob/main/clean/grades/${String(termCode)}.csv#L421`,
      rawCsvUrl: `https://github.com/Madgrades/madgrades-course-data/blob/main/raw/${String(termCode)}-PDGR.csv#L812`,
    });
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Spring 2025", "Fall 2025", "Spring 2026"],
        termCodes: [1254, 1262, 1264],
        // The instructor taught Spring 2025 and Spring 2026 only.
        series: [
          {
            name: "Cumulative",
            tone: "primary",
            values: [3.0, 3.1, 3.3],
            graded: [100, 100, 100],
          },
          {
            name: "Marc Renault",
            tone: "compare",
            values: [3.2, undefined, 3.6],
            graded: [100, undefined, 100],
          },
        ],
        sources: new Map([
          [1254, source(1254)],
          [1262, source(1262)],
        ]),
        citationIdPrefix: "gpa-term",
      },
    });
    const row = (term: string) =>
      new RegExp(`<tr><th scope="row"[^>]*>${term}</th>([\\s\\S]*?)</tr>`).exec(
        html,
      )?.[1] ?? "";
    // The row's GPA is the instructor's when they taught, else the course's.
    expect(row("Spring 2025")).toMatch(
      /<td[^>]*>3\.00(?:<span class="graded-inline"[^>]*>[^<]*<\/span>)?<\/td><td class="graded-cell"[^>]*>[^<]*<\/td><td[^>]*>3\.20<a class="term-cite" href="#gpa-term-1254"[^>]*>§<\/a>(?:<span class="graded-inline"[^>]*>[^<]*<\/span>)?<\/td>/,
    );
    expect(row("Fall 2025")).toMatch(
      /<td[^>]*>3\.10<a class="term-cite" href="#gpa-term-1262"[^>]*>§<\/a>(?:<span class="graded-inline"[^>]*>[^<]*<\/span>)?<\/td><td class="graded-cell"[^>]*>[^<]*<\/td><td[^>]*>No grades<\/td>/,
    );
    // No sources for Spring 2026, so no row to link to.
    expect(row("Spring 2026")).not.toContain("term-cite");
    // A line under the table says what the § links to.
    expect(html).toContain(
      "§ links to that term&#39;s grade report and GPA calculation.",
    );
  });

  it("links no table GPA without a citation list to point at", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: ["Spring 2026"],
        termCodes: [1264],
        series: [
          { name: "Cumulative", tone: "primary", values: [3.3], graded: [100] },
        ],
      },
    });
    expect(html).not.toContain("term-cite");
    expect(html).not.toContain("term-cite-key");
  });

  it("shades the COVID-19 semesters with a key on every chart that has them", async () => {
    const container = await AstroContainer.create();
    const codes = [1192, 1194, 1202, 1204, 1212, 1214, 1222, 1224];
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: codes.map((code) => termOf(code).label),
        termCodes: codes,
        series: [
          {
            name: "All semesters",
            tone: "primary" as const,
            values: [2.8, 2.85, 2.9, 3.8, 3.1, 3.1, 3.05, 3.1],
            graded: [100, 100, 100, 100, 100, 100, 100, 100],
          },
        ],
      },
    });
    // No trend, and still one band behind both the bars and dots layers,
    // over Spring 2020 to Spring 2021: columns 3 to 5 of 8.
    expect(html).not.toContain(`class="gpa-trend`);
    expect(html.match(/class="pandemic-band"/g)).toHaveLength(1);
    expect(html).toMatch(/class="pandemic-band" x="375" y="0" width="375"/);
    // Dashed edges mark where it starts and ends, since the tint alone is
    // close to the card's color.
    expect(html.match(/class="pandemic-band-edge" x1="375"/g)).toHaveLength(1);
    expect(html.match(/class="pandemic-band-edge" x1="750"/g)).toHaveLength(1);
    expect(html.match(/COVID-19 semesters/g)).toHaveLength(1);
  });

  it("has no band or key without pandemic terms", async () => {
    const container = await AstroContainer.create();
    const codes = [1172, 1174, 1182, 1184];
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: codes.map((code) => termOf(code).label),
        termCodes: codes,
        series: [
          {
            name: "All semesters",
            tone: "primary" as const,
            values: [2.8, 2.85, 2.9, 3],
            graded: [100, 100, 100, 100],
          },
        ],
      },
    });
    expect(html).not.toContain("pandemic-band");
    expect(html).not.toContain("COVID-19 semesters");
  });

  it("draws a trend line only when given a trend", async () => {
    const container = await AstroContainer.create();
    const codes = [1192, 1194, 1202, 1204, 1212, 1214, 1222, 1224];
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: codes.map((code) => termOf(code).label),
        termCodes: codes,
        series: [
          {
            name: "All semesters",
            tone: "primary" as const,
            values: [2.8, 2.85, 2.9, 3.2, 3.1, 3.1, 3.05, 3.1],
            graded: [100, 100, 100, 100, 100, 100, 100, 100],
          },
        ],
        trend: {
          first: termOf(1192),
          last: termOf(1224),
          start: 2.8,
          end: 3.15,
          fit: 0.7,
        },
      },
    });
    // One line in each of the bars and dots layers, from the first
    // column's centre to the last's.
    expect(html.match(/class="gpa-trend-line"/g)).toHaveLength(2);
    expect(html).toMatch(
      /class="gpa-trend-line" x1="62.5" y1="[\d.]+" x2="937.5"/,
    );
  });

  it("joins no per-term dots with a line; only a fitted trend is a line", async () => {
    const container = await AstroContainer.create();
    const codes = [1192, 1194, 1202, 1204];
    const html = await container.renderToString(GpaChart, {
      props: {
        terms: codes.map((code) => termOf(code).label),
        termCodes: codes,
        series: [
          {
            name: "First",
            tone: "primary",
            values: [2.8, 3.0, undefined, 3.1],
            graded: [100, 100, undefined, 100],
          },
          {
            name: "Second",
            tone: "compare",
            values: [2.6, 2.7, 2.9, 3.0],
            graded: [100, 100, 100, 100],
          },
        ],
        trend: {
          first: termOf(1192),
          last: termOf(1204),
          start: 2.8,
          end: 3.1,
          fit: 0.7,
        },
      },
    });
    const dots =
      /<g class="dots-layer">(.*?)<\/g>/s.exec(html)?.[1] ?? "missing";
    // The grid is the layer's only path, and the trend its only line.
    expect(dots.match(/<path/g)).toHaveLength(1);
    expect(dots).toMatch(/<path class="grid"/);
    expect(dots).not.toMatch(/<polyline/);
    expect(dots.match(/<line/g)).toHaveLength(1);
    expect(dots).toMatch(/<line class="gpa-trend-line"/);
  });
});

describe("isLabelledTerm", () => {
  it("always labels the first and last terms, every nth between", () => {
    // 60 terms, every 2nd: 0, then 3, 5, ..., 59 (1 gives way to 0).
    const shown = [...Array(60).keys()].filter((i) => isLabelledTerm(i, 60, 2));
    expect(shown[0]).toBe(0);
    expect(shown[1]).toBe(3);
    expect(shown.at(-1)).toBe(59);
    // 9 terms, every 4th: the grid from the end (8, 4, 0) already has 0.
    expect([...Array(9).keys()].filter((i) => isLabelledTerm(i, 9, 4))).toEqual(
      [0, 4, 8],
    );
    expect([...Array(5).keys()].filter((i) => isLabelledTerm(i, 5, 1))).toEqual(
      [0, 1, 2, 3, 4],
    );
  });
});
